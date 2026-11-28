from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database

MIGRATION_ID = "002_collection_jobs"


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    if "collection_jobs" not in existing:
        db.create_collection("collection_jobs")
    if "scheduler_state" not in existing:
        db.create_collection("scheduler_state")

    db["collection_jobs"].create_index(
        [("job_id", ASCENDING)],
        unique=True,
        name="collection_jobs_job_id_unique",
    )
    db["collection_jobs"].create_index(
        [("idempotency_key", ASCENDING)],
        unique=True,
        name="collection_jobs_idempotency_unique",
    )
    db["collection_jobs"].create_index(
        [("status", ASCENDING), ("run_after", ASCENDING), ("priority", DESCENDING)],
        name="collection_jobs_claim",
    )
    db["collection_jobs"].create_index(
        [("lease_until", ASCENDING)],
        name="collection_jobs_lease_until",
    )
    db["collection_jobs"].create_index(
        [("resource_id", ASCENDING), ("type", ASCENDING)],
        name="collection_jobs_resource_type",
    )

    if db["scheduler_state"].find_one({"_id": "global"}) is None:
        db["scheduler_state"].insert_one({"_id": "global", "paused": False})