from pymongo import ASCENDING
from pymongo.database import Database
from pymongo.errors import OperationFailure

MIGRATION_ID = "009_relationships_scope_unique"


def up(db: Database) -> None:
    rel = db["relationships"]
    try:
        rel.drop_index("relationships_id_unique")
    except OperationFailure:
        pass
    rel.create_index(
        [("dataset_scope", ASCENDING), ("id", ASCENDING)],
        unique=True,
        name="relationships_scope_id_unique",
    )
