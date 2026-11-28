from __future__ import annotations

import random

import httpx
from pymongo.database import Database

from econet_worker.collectors.runner import run_collect
from econet_worker.jobs.models import JobType
from econet_worker.jobs.repository import JobRepository
from econet_worker.log_util import log


def _is_transient(exc: BaseException) -> bool:
    if isinstance(exc, (httpx.HTTPError, httpx.TimeoutException, OSError)):
        return True
    if isinstance(exc, RuntimeError):
        detail = str(exc).lower()
        return "fetch failed" in detail or "unreachable" in detail
    return False


def _retry_delay(attempt: int) -> float:
    base = min(60, 2 ** attempt)
    return base + random.uniform(0, 1)


def execute_job(db: Database, job: dict, worker_id: str) -> None:
    repo = JobRepository(db)
    job_type = job.get("type")
    if job_type != JobType.COLLECT_SOURCE.value:
        repo.dead_letter(job, worker_id, f"unsupported job type {job_type!r}")
        return

    source_id = job["resource_id"]
    try:
        run_collect(db, source_id, force=False)
        if not repo.complete(job, worker_id):
            log("warn", "complete rejected stale lease", job_id=job["job_id"], worker=worker_id)
    except (RuntimeError, httpx.HTTPError, OSError, ValueError) as exc:
        detail = str(exc)
        if _is_transient(exc):
            delay = _retry_delay(int(job.get("attempt", 1)))
            repo.schedule_retry(job, worker_id, detail, delay_seconds=delay)
            log("warn", "collect job retry scheduled", job_id=job["job_id"], delay_s=delay, detail=detail)
        else:
            repo.dead_letter(job, worker_id, detail)
            log("error", "collect job dead letter", job_id=job["job_id"], detail=detail)