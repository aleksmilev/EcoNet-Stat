from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_baseline import seed_baseline_observations


def test_seed_baseline_idempotent(mongo_db) -> None:
    run_migrations(mongo_db)
    first = seed_baseline_observations(mongo_db)
    assert first["ingested"] >= 1
    assert first["quarantined"] == 0
    second = seed_baseline_observations(mongo_db)
    assert second["unchanged"] >= 1
    assert second["ingested"] == 0
    assert mongo_db["observations"].count_documents({"dataset_scope": "LIVE"}) == first["ingested"]
    assert mongo_db["observations"].count_documents({"dataset_scope": "DEMO"}) == 0


def test_retire_demo_scope_migration(mongo_db) -> None:
    import importlib

    retire = importlib.import_module("econet_worker.db.migrations.010_retire_demo_scope")
    mongo_db["observations"].insert_one({"dataset_scope": "DEMO", "id": "old"})
    mongo_db["simulation_neighbor_effects"].insert_one({"dataset_scope": "DEMO", "id": "agri_rel-1"})
    mongo_db["observations"].insert_one({"dataset_scope": "LIVE", "id": "keep"})
    mongo_db["audit_events"].insert_one({"dataset_scope": "DEMO", "type": "history"})
    retire.up(mongo_db)
    assert mongo_db["observations"].count_documents({"dataset_scope": "DEMO"}) == 0
    assert mongo_db["simulation_neighbor_effects"].count_documents({}) == 0
    assert mongo_db["observations"].count_documents({"id": "keep"}) == 1
    assert mongo_db["audit_events"].count_documents({"type": "history"}) == 1
