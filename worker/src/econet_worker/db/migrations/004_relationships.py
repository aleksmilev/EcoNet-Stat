from pymongo import ASCENDING
from pymongo.database import Database

MIGRATION_ID = "004_relationships"


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    for name in ("relationships", "relationship_evidence", "relationship_measurements"):
        if name not in existing:
            db.create_collection(name)

    rel = db["relationships"]
    rel.create_index([("id", ASCENDING)], unique=True, name="relationships_id_unique")
    rel.create_index(
        [("dataset_scope", ASCENDING), ("related_presentation_sector_ids", ASCENDING)],
        name="relationships_scope_sector",
    )

    ev = db["relationship_evidence"]
    ev.create_index([("id", ASCENDING)], unique=True, name="relationship_evidence_id_unique")
    ev.create_index(
        [("relationship_id", ASCENDING), ("dataset_scope", ASCENDING)],
        name="relationship_evidence_rel_scope",
    )

    meas = db["relationship_measurements"]
    meas.create_index([("id", ASCENDING)], unique=True, name="relationship_measurements_id_unique")
    meas.create_index(
        [("relationship_id", ASCENDING), ("dataset_scope", ASCENDING)],
        name="relationship_measurements_rel_scope",
    )