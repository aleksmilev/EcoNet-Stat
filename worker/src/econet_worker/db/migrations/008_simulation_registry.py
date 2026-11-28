from pymongo import ASCENDING
from pymongo.database import Database

MIGRATION_ID = "008_simulation_registry"

_COLLECTIONS = (
    "simulation_sector_profiles",
    "simulation_neighbor_effects",
    "simulation_presets",
    "simulation_hourly_templates",
)


def up(db: Database) -> None:
    existing = set(db.list_collection_names())
    for name in _COLLECTIONS:
        if name not in existing:
            db.create_collection(name)

    profiles = db["simulation_sector_profiles"]
    profiles.create_index(
        [("dataset_scope", ASCENDING), ("id", ASCENDING)],
        unique=True,
        name="simulation_sector_profiles_scope_id",
    )

    neighbors = db["simulation_neighbor_effects"]
    neighbors.create_index(
        [("dataset_scope", ASCENDING), ("id", ASCENDING)],
        unique=True,
        name="simulation_neighbor_effects_scope_id",
    )
    neighbors.create_index(
        [("dataset_scope", ASCENDING), ("sector_id", ASCENDING)],
        name="simulation_neighbor_effects_scope_sector",
    )

    presets = db["simulation_presets"]
    presets.create_index(
        [("dataset_scope", ASCENDING), ("id", ASCENDING)],
        unique=True,
        name="simulation_presets_scope_id",
    )
    presets.create_index(
        [("dataset_scope", ASCENDING), ("sector_id", ASCENDING)],
        name="simulation_presets_scope_sector",
    )

    hourly = db["simulation_hourly_templates"]
    hourly.create_index(
        [("dataset_scope", ASCENDING), ("sector_id", ASCENDING)],
        unique=True,
        name="simulation_hourly_templates_scope_sector",
    )
