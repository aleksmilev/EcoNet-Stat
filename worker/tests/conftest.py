from __future__ import annotations

import os

import pytest

from econet_worker.mongo import get_client


@pytest.fixture(scope="session", autouse=True)
def _use_test_database() -> None:
    # Always isolate tests — never wipe the live compose database.
    os.environ["MONGODB_DATABASE"] = os.environ.get("MONGODB_TEST_DATABASE", "econet_stat_test")
    get_client.cache_clear()


@pytest.fixture()
def mongo_db():
    if not os.environ.get("MONGODB_WORKER_URI"):
        pytest.skip("MONGODB_WORKER_URI not configured — Mongo integration tests skipped")

    from econet_worker.db.connection import get_db
    from econet_worker.db.migrations.runner import run_migrations

    db = get_db()
    run_migrations(db)
    for name in db.list_collection_names():
        db[name].delete_many({})
    yield db
    for name in db.list_collection_names():
        db[name].delete_many({})
    get_client.cache_clear()