from __future__ import annotations

import uuid
from datetime import UTC, datetime, timedelta
from typing import Any

from pymongo import ReturnDocument
from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from econet_worker.jobs.models import LEASE_SECONDS, MAX_ATTEMPTS_DEFAULT, JobStatus, JobType


class JobRepository:
    def __init__(self, db: Database) -> None:
        self._coll = db["collection_jobs"]

    def enqueue_collect(
        self,
        source_id: str,
        *,
        scheduled_slot: datetime,
        priority: int = 100,
        max_attempts: int = MAX_ATTEMPTS_DEFAULT,
    ) -> str | None:
        slot_utc = scheduled_slot.astimezone(UTC).replace(second=0, microsecond=0)
        idempotency_key = f"collect:{source_id}:{slot_utc.isoformat()}"
        job_id = str(uuid.uuid4())
        now = datetime.now(UTC)
        doc = {
            "job_id": job_id,
            "type": JobType.COLLECT_SOURCE.value,
            "resource_id": source_id,
            "idempotency_key": idempotency_key,
            "status": JobStatus.PENDING.value,
            "priority": priority,
            "attempt": 0,
            "max_attempts": max_attempts,
            "run_after": now,
            "lease_owner": None,
            "lease_until": None,
            "fencing_token": 0,
            "created_at": now,
            "updated_at": now,
            "last_error": None,
            "trace_id": job_id[:8],
        }
        try:
            self._coll.insert_one(doc)
            return job_id
        except DuplicateKeyError:
            return None

    def enqueue_collect_coalesced(self, source_id: str, *, priority: int = 100) -> str | None:
        """Single in-flight collect job per source (missed polls coalesced)."""
        now = datetime.now(UTC)
        active = self._coll.find_one(
            {
                "resource_id": source_id,
                "type": JobType.COLLECT_SOURCE.value,
                "status": {
                    "$in": [
                        JobStatus.PENDING.value,
                        JobStatus.RUNNING.value,
                        JobStatus.RETRY_SCHEDULED.value,
                    ],
                },
            },
        )
        if active:
            return None
        idempotency_key = f"collect:{source_id}:coalesce:{now.strftime('%Y-%m-%dT%H')}"
        job_id = str(uuid.uuid4())
        doc = {
            "job_id": job_id,
            "type": JobType.COLLECT_SOURCE.value,
            "resource_id": source_id,
            "idempotency_key": idempotency_key,
            "status": JobStatus.PENDING.value,
            "priority": priority,
            "attempt": 0,
            "max_attempts": MAX_ATTEMPTS_DEFAULT,
            "run_after": now,
            "lease_owner": None,
            "lease_until": None,
            "fencing_token": 0,
            "created_at": now,
            "updated_at": now,
            "last_error": None,
            "trace_id": job_id[:8],
        }
        try:
            self._coll.insert_one(doc)
            return job_id
        except DuplicateKeyError:
            return None

    def claim_next(self, worker_id: str) -> dict[str, Any] | None:
        now = datetime.now(UTC)
        lease_until = now + timedelta(seconds=LEASE_SECONDS)
        # Fresh / retry claims increment attempt.
        claimed = self._coll.find_one_and_update(
            {
                "status": {"$in": [JobStatus.PENDING.value, JobStatus.RETRY_SCHEDULED.value]},
                "run_after": {"$lte": now},
            },
            {
                "$set": {
                    "status": JobStatus.RUNNING.value,
                    "lease_owner": worker_id,
                    "lease_until": lease_until,
                    "updated_at": now,
                },
                "$inc": {"attempt": 1, "fencing_token": 1},
            },
            sort=[("priority", -1), ("run_after", 1)],
            return_document=ReturnDocument.AFTER,
        )
        if claimed:
            return claimed
        # Expired lease reclaim does not burn an attempt.
        return self._coll.find_one_and_update(
            {
                "status": JobStatus.RUNNING.value,
                "lease_until": {"$lt": now},
            },
            {
                "$set": {
                    "status": JobStatus.RUNNING.value,
                    "lease_owner": worker_id,
                    "lease_until": lease_until,
                    "updated_at": now,
                },
                "$inc": {"fencing_token": 1, "reclaim_count": 1},
            },
            sort=[("priority", -1), ("run_after", 1)],
            return_document=ReturnDocument.AFTER,
        )

    def renew_lease(self, job: dict[str, Any], worker_id: str) -> bool:
        now = datetime.now(UTC)
        lease_until = now + timedelta(seconds=LEASE_SECONDS)
        result = self._coll.update_one(
            {
                "job_id": job["job_id"],
                "lease_owner": worker_id,
                "fencing_token": job["fencing_token"],
                "status": JobStatus.RUNNING.value,
            },
            {"$set": {"lease_until": lease_until, "updated_at": now}},
        )
        return result.modified_count == 1

    def complete(self, job: dict[str, Any], worker_id: str) -> bool:
        now = datetime.now(UTC)
        # Free hour-coalesce idempotency slot so another collect can enqueue same hour.
        done_key = f"{job.get('idempotency_key', job['job_id'])}:done:{job['job_id']}"
        result = self._coll.update_one(
            {
                "job_id": job["job_id"],
                "lease_owner": worker_id,
                "fencing_token": job["fencing_token"],
                "status": JobStatus.RUNNING.value,
            },
            {
                "$set": {
                    "status": JobStatus.COMPLETED.value,
                    "idempotency_key": done_key,
                    "lease_owner": None,
                    "lease_until": None,
                    "updated_at": now,
                    "last_error": None,
                },
            },
        )
        return result.modified_count == 1

    def schedule_retry(
        self,
        job: dict[str, Any],
        worker_id: str,
        error: str,
        *,
        delay_seconds: float,
    ) -> bool:
        now = datetime.now(UTC)
        attempt = int(job.get("attempt", 1))
        max_attempts = int(job.get("max_attempts", MAX_ATTEMPTS_DEFAULT))
        if attempt >= max_attempts:
            return self.dead_letter(job, worker_id, error)
        run_after = now + timedelta(seconds=delay_seconds)
        result = self._coll.update_one(
            {
                "job_id": job["job_id"],
                "lease_owner": worker_id,
                "fencing_token": job["fencing_token"],
                "status": JobStatus.RUNNING.value,
            },
            {
                "$set": {
                    "status": JobStatus.RETRY_SCHEDULED.value,
                    "run_after": run_after,
                    "lease_owner": None,
                    "lease_until": None,
                    "updated_at": now,
                    "last_error": error[:2000],
                },
            },
        )
        return result.modified_count == 1

    def dead_letter(self, job: dict[str, Any], worker_id: str, error: str) -> bool:
        now = datetime.now(UTC)
        result = self._coll.update_one(
            {
                "job_id": job["job_id"],
                "lease_owner": worker_id,
                "fencing_token": job["fencing_token"],
                "status": JobStatus.RUNNING.value,
            },
            {
                "$set": {
                    "status": JobStatus.DEAD_LETTER.value,
                    "lease_owner": None,
                    "lease_until": None,
                    "updated_at": now,
                    "last_error": error[:2000],
                },
            },
        )
        return result.modified_count == 1

    def replay(self, job_id: str) -> bool:
        now = datetime.now(UTC)
        result = self._coll.update_one(
            {"job_id": job_id, "status": JobStatus.DEAD_LETTER.value},
            {
                "$set": {
                    "status": JobStatus.PENDING.value,
                    "run_after": now,
                    "attempt": 0,
                    "lease_owner": None,
                    "lease_until": None,
                    "updated_at": now,
                    "last_error": None,
                },
            },
        )
        return result.modified_count == 1

    def list_jobs(self, *, limit: int = 50, status: str | None = None) -> list[dict[str, Any]]:
        query: dict[str, Any] = {}
        if status:
            query["status"] = status
        return list(self._coll.find(query).sort("updated_at", -1).limit(limit))


class SchedulerStateRepository:
    def __init__(self, db: Database) -> None:
        self._coll = db["scheduler_state"]

    def is_paused(self) -> bool:
        doc = self._coll.find_one({"_id": "global"})
        return bool(doc and doc.get("paused"))

    def set_paused(self, paused: bool) -> None:
        self._coll.update_one(
            {"_id": "global"},
            {"$set": {"paused": paused}},
            upsert=True,
        )