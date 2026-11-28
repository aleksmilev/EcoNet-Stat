from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_relationships import seed_relationships


def test_seed_relationships_idempotent(mongo_db) -> None:
    run_migrations(mongo_db)
    first = seed_relationships(mongo_db)
    second = seed_relationships(mongo_db)
    assert first["relationships"] == 3
    assert first["relationship_evidence"] == 3
    assert second["relationships"] == 3
    assert mongo_db["relationships"].count_documents({"dataset_scope": "DEMO"}) == 3
    assert mongo_db["relationships"].count_documents({"dataset_scope": "LIVE"}) == 0
    demo = mongo_db["relationships"].find_one({"id": "demo_cost_price_to_expenditure"})
    assert demo is not None
    assert demo.get("weight") is None
    assert demo.get("scenario_supported") is False


def test_seed_relationships_sector_filter(mongo_db) -> None:
    from econet_worker.db.repos.relationships import RelationshipRepository

    run_migrations(mongo_db)
    seed_relationships(mongo_db)
    repo = RelationshipRepository(mongo_db)
    mfg = repo.list_relationships(dataset_scope="DEMO", presentation_sector_id="manufacturing")
    assert len(mfg) == 3
    other = repo.list_relationships(dataset_scope="DEMO", presentation_sector_id="agri")
    assert len(other) == 0