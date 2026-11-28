import json

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_relationships import seed_relationships
from econet_worker.registry.paths import config_dir


def _config() -> dict:
    path = config_dir() / "relationships" / "demo_edges.json"
    return json.loads(path.read_text(encoding="utf-8"))


def _expected_for_sector(cfg: dict, sector_id: str) -> int:
    return sum(
        1
        for r in cfg["relationships"]
        if r.get("dataset_scope", "DEMO") == "DEMO"
        and sector_id in (r.get("related_presentation_sector_ids") or [])
    )


def test_seed_relationships_idempotent(mongo_db) -> None:
    # Counts are derived from the config so the test tracks the seeded presentation registry
    # (rev 2 grew it from 3 manufacturing edges to all eight sectors).
    cfg = _config()
    n_rel = len(cfg["relationships"])
    n_ev = len(cfg["evidence"])
    assert n_rel > 0

    run_migrations(mongo_db)
    first = seed_relationships(mongo_db)
    second = seed_relationships(mongo_db)
    assert first["relationships"] == n_rel
    assert first["relationship_evidence"] == n_ev
    assert second["relationships"] == n_rel
    assert mongo_db["relationships"].count_documents({"dataset_scope": "DEMO"}) == n_rel
    assert mongo_db["relationships"].count_documents({"dataset_scope": "LIVE"}) == 0
    demo = mongo_db["relationships"].find_one({"id": "demo_cost_price_to_expenditure"})
    assert demo is not None
    assert demo.get("weight") is None
    assert demo.get("scenario_supported") is False


def test_seed_relationships_sector_filter(mongo_db) -> None:
    from econet_worker.db.repos.relationships import RelationshipRepository

    cfg = _config()
    run_migrations(mongo_db)
    seed_relationships(mongo_db)
    repo = RelationshipRepository(mongo_db)
    for sector_id in ("manufacturing", "agri"):
        got = repo.list_relationships(dataset_scope="DEMO", presentation_sector_id=sector_id)
        assert len(got) == _expected_for_sector(cfg, sector_id)
        assert all(sector_id in r["related_presentation_sector_ids"] for r in got)
    assert repo.list_relationships(dataset_scope="LIVE", presentation_sector_id="manufacturing") == []
