from pymongo import ASCENDING
from pymongo.database import Database

MIGRATION_ID = "007_relationship_models"


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    if "relationship_models" not in existing:
        db.create_collection("relationship_models")
    coll = db["relationship_models"]
    coll.create_index(
        [("id", ASCENDING), ("version", ASCENDING)],
        unique=True,
        name="relationship_models_id_version_unique",
    )
    coll.create_index(
        [("dataset_scope", ASCENDING), ("relationship_id", ASCENDING), ("status", ASCENDING)],
        name="relationship_models_scope_rel_status",
    )