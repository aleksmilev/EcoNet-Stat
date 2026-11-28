from __future__ import annotations

from datetime import UTC, datetime
from typing import Any, Literal

from pymongo.database import Database

DatasetScope = Literal["LIVE", "DEMO"]


def activate_model_pointer(
    db: Database,
    *,
    relationship_id: str,
    dataset_scope: DatasetScope,
    model_id: str,
    version: int,
    expected_previous: str | None,
) -> bool:
    query: dict[str, Any] = {"id": relationship_id, "dataset_scope": dataset_scope}
    if expected_previous is None:
        query["$or"] = [
            {"active_model_id": None},
            {"active_model_id": {"$exists": False}},
        ]
    else:
        query["active_model_id"] = expected_previous

    result = db["relationships"].find_one_and_update(
        query,
        {
            "$set": {
                "active_model_id": model_id,
                "active_model_version": version,
                "scenario_supported": True,
                "updated_at": datetime.now(UTC),
            },
        },
    )
    return result is not None


def rollback_model_pointer(
    db: Database,
    *,
    relationship_id: str,
    dataset_scope: DatasetScope,
    model_id: str,
    version: int,
) -> bool:
    rel = db["relationships"].find_one({"id": relationship_id, "dataset_scope": dataset_scope})
    if not rel:
        return False
    current = rel.get("active_model_id")
    if current != model_id:
        return False
    db["relationship_models"].update_one(
        {"id": model_id, "version": version, "dataset_scope": dataset_scope},
        {"$set": {"status": "approved", "updated_at": datetime.now(UTC)}},
    )
    newer = list(
        db["relationship_models"].find(
            {
                "id": model_id,
                "dataset_scope": dataset_scope,
                "version": {"$gt": version},
            },
        ),
    )
    for doc in newer:
        db["relationship_models"].update_one(
            {"_id": doc["_id"]},
            {"$set": {"status": "superseded", "updated_at": datetime.now(UTC)}},
        )
    return activate_model_pointer(
        db,
        relationship_id=relationship_id,
        dataset_scope=dataset_scope,
        model_id=model_id,
        version=version,
        expected_previous=current,
    )