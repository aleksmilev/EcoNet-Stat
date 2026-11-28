from __future__ import annotations

from typing import Any, Literal

from pymongo.database import Database

DatasetScope = Literal["LIVE", "DEMO"]


class RelationshipRepository:
    def __init__(self, db: Database) -> None:
        self._db = db

    def list_relationships(
        self,
        *,
        dataset_scope: DatasetScope,
        presentation_sector_id: str | None = None,
    ) -> list[dict[str, Any]]:
        filt: dict[str, Any] = {"dataset_scope": dataset_scope}
        if presentation_sector_id:
            filt["related_presentation_sector_ids"] = presentation_sector_id
        return list(
            self._db["relationships"]
            .find(filt, projection={"_id": 0})
            .sort("id", 1),
        )

    def list_evidence(
        self,
        relationship_id: str,
        *,
        dataset_scope: DatasetScope,
    ) -> list[dict[str, Any]]:
        return list(
            self._db["relationship_evidence"].find(
                {"relationship_id": relationship_id, "dataset_scope": dataset_scope},
                projection={"_id": 0},
            ),
        )