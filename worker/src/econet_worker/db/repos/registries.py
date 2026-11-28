from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from pymongo.database import Database


class RegistryRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    def upsert_many(self, collection: str, docs: list[dict[str, Any]], *, registry_version: int) -> int:
        coll = self._db[collection]
        count = 0
        now = datetime.now(UTC)
        for doc in docs:
            item_id = doc["id"]
            payload = {**doc, "registry_version": registry_version, "seeded_at": now}
            coll.replace_one({"id": item_id}, payload, upsert=True)
            count += 1
        return count