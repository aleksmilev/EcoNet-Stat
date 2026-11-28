from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database

MIGRATION_ID = "003_ai_runs"


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    if "ai_runs" not in existing:
        db.create_collection("ai_runs")
    coll = db["ai_runs"]
    coll.create_index([("run_id", ASCENDING)], unique=True, name="ai_runs_run_id_unique")
    coll.create_index([("created_at", DESCENDING)], name="ai_runs_created_at")
    coll.create_index([("source_id", ASCENDING)], name="ai_runs_source_id")