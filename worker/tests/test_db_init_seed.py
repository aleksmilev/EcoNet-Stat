from econet_worker.db.migrations.runner import applied_migration_ids, run_migrations
from econet_worker.db.seed import seed_registries


def test_migrations_idempotent(mongo_db) -> None:
    first = run_migrations(mongo_db)
    second = run_migrations(mongo_db)
    assert first >= 1
    assert second == 0
    assert "001_init_collections" in applied_migration_ids(mongo_db)


def test_seed_registries(mongo_db) -> None:
    run_migrations(mongo_db)
    counts = seed_registries(mongo_db)
    assert counts["sectors"] >= 8
    assert mongo_db["sectors"].count_documents({"kind": "presentation"}) == 8
    assert mongo_db["indicators"].count_documents({}) >= 3
    assert mongo_db["sources"].count_documents({}) >= 2