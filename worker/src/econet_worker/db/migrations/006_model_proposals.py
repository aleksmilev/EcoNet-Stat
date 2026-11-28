from pymongo import ASCENDING, DESCENDING
from pymongo.database import Database

MIGRATION_ID = "006_model_proposals"


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    if "model_proposals" not in existing:
        db.create_collection("model_proposals")
    coll = db["model_proposals"]
    coll.create_index([("id", ASCENDING)], unique=True, name="model_proposals_id_unique")
    coll.create_index([("context_hash", ASCENDING)], name="model_proposals_context_hash")
    coll.create_index(
        [("dataset_scope", ASCENDING), ("created_at", DESCENDING)],
        name="model_proposals_scope_created",
    )