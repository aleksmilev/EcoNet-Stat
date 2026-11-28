from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from pymongo.database import Database

MAX_EVIDENCE_EXCERPT_CHARS = 2048


class SourceDocumentRepository:
    def __init__(self, db: Database) -> None:
        self._coll = db["source_documents"]

    def insert_metadata(self, doc: dict[str, Any]) -> str:
        excerpt = doc.get("evidence_excerpt")
        if excerpt is not None and len(str(excerpt)) > MAX_EVIDENCE_EXCERPT_CHARS:
            msg = f"evidence_excerpt exceeds {MAX_EVIDENCE_EXCERPT_CHARS} characters"
            raise ValueError(msg)
        payload = dict(doc)
        payload.setdefault("created_at", datetime.now(UTC))
        self._coll.replace_one({"id": payload["id"]}, payload, upsert=True)
        return str(payload["id"])