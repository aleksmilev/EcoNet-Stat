from __future__ import annotations

from datetime import UTC, datetime
from typing import Any
from uuid import uuid4

from pymongo.database import Database
from pymongo.errors import DuplicateKeyError

from econet_worker.db.identity import identity_hash_from_observation


class ObservationRepository:
    def __init__(self, db: Database) -> None:
        self._coll = db["observations"]

    def publish_revision(self, doc: dict[str, Any]) -> dict[str, Any]:
        payload = dict(doc)
        payload["identity_hash"] = identity_hash_from_observation(payload)
        payload.setdefault("published_at", datetime.now(UTC))
        if payload.get("publication_status") != "published":
            msg = "publish_revision requires publication_status published"
            raise ValueError(msg)
        if payload.get("value") is None and payload.get("missing_reason") is None:
            msg = "missing observation must set missing_reason"
            raise ValueError(msg)

        client = self._coll.database.client
        scope = payload["dataset_scope"]
        identity_hash = payload["identity_hash"]

        for attempt in range(3):
            try:
                with client.start_session() as session, session.start_transaction():
                    latest = self._coll.find_one(
                        {"dataset_scope": scope, "identity_hash": identity_hash},
                        sort=[("revision", -1)],
                        session=session,
                    )
                    next_revision = 1 if not latest else int(latest["revision"]) + 1
                    payload["revision"] = next_revision
                    payload["is_current"] = True

                    self._coll.update_many(
                        {
                            "dataset_scope": scope,
                            "identity_hash": identity_hash,
                            "is_current": True,
                        },
                        {"$set": {"is_current": False}},
                        session=session,
                    )
                    self._coll.insert_one(payload, session=session)
                    return payload
            except DuplicateKeyError:
                if attempt == 2:
                    raise
        msg = "failed to publish observation revision"
        raise RuntimeError(msg)

    def get_current(self, dataset_scope: str, identity_hash: str) -> dict[str, Any] | None:
        return self._coll.find_one(
            {
                "dataset_scope": dataset_scope,
                "identity_hash": identity_hash,
                "is_current": True,
                "publication_status": "published",
            },
        )

    def list_revisions(self, dataset_scope: str, identity_hash: str) -> list[dict[str, Any]]:
        return list(
            self._coll.find(
                {"dataset_scope": dataset_scope, "identity_hash": identity_hash},
            ).sort("revision", 1),
        )


class QuarantineRepository:
    def __init__(self, db: Database) -> None:
        self._coll = db["observation_quarantine"]

    @staticmethod
    def _prepare(doc: dict[str, Any]) -> dict[str, Any]:
        payload = dict(doc)
        payload.setdefault("rejected_at", datetime.now(UTC))
        # observation_quarantine has a unique index on ``id`` (migration 001). Without an
        # explicit value every row would collide on null after the first insert.
        payload.setdefault("id", f"q_{uuid4().hex}")
        return payload

    def insert(self, doc: dict[str, Any]) -> None:
        self._coll.insert_one(self._prepare(doc))

    def insert_returning_id(self, doc: dict[str, Any]) -> str:
        payload = self._prepare(doc)
        result = self._coll.insert_one(payload)
        return str(result.inserted_id)