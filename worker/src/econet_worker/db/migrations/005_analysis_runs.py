from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database

MIGRATION_ID = "005_analysis_runs"


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    if "analysis_runs" not in existing:
        db.create_collection("analysis_runs")
    coll = db["analysis_runs"]
    coll.create_index(
        [("dataset_scope", ASCENDING), ("id", ASCENDING)],
        unique=True,
        name="analysis_runs_scope_id_unique",
    )
    coll.create_index(
        [("dataset_scope", ASCENDING), ("created_at", DESCENDING)],
        name="analysis_runs_scope_created",
    )
    coll.create_index(
        [("dataset_scope", ASCENDING), ("method", ASCENDING)],
        name="analysis_runs_scope_method",
    )