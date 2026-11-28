from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_demo import seed_demo_observations


def test_seed_demo_idempotent(mongo_db) -> None:
    run_migrations(mongo_db)
    first = seed_demo_observations(mongo_db)
    assert first["ingested"] >= 1
    second = seed_demo_observations(mongo_db)
    assert second["unchanged"] >= 1
    assert second["ingested"] == 0
    assert mongo_db["observations"].count_documents({"dataset_scope": "DEMO"}) == first["ingested"]