import json

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_relationships import seed_relationships
from econet_worker.registry.paths import config_dir


def _config() -> dict:
    path = config_dir() / "relationships" / "sector_links.json"
    return json.loads(path.read_text(encoding="utf-8"))


def _expected_for_sector(cfg: dict, sector_id: str) -> int:
    return sum(1 for r in cfg["relationships"] if sector_id in (r.get("related_presentation_sector_ids") or []))


def test_seed_relationships_idempotent(mongo_db) -> None:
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
    assert mongo_db["relationships"].count_documents({"dataset_scope": "LIVE"}) == n_rel
    assert mongo_db["relationships"].count_documents({"dataset_scope": {"$ne": "LIVE"}}) == 0
    cost = mongo_db["relationships"].find_one({"id": "cost_price_to_manufacturing_expenditure"})
    assert cost is not None
    assert cost.get("scenario_supported") is False


def test_seed_relationships_prunes_retired_links(mongo_db) -> None:
    run_migrations(mongo_db)
    mongo_db["relationships"].insert_one({"id": "retired_edge", "dataset_scope": "LIVE"})
    mongo_db["relationship_evidence"].insert_one(
        {"id": "ev_retired_edge", "relationship_id": "retired_edge", "dataset_scope": "LIVE"},
    )
    seed_relationships(mongo_db)
    assert mongo_db["relationships"].find_one({"id": "retired_edge"}) is None
    assert mongo_db["relationship_evidence"].find_one({"id": "ev_retired_edge"}) is None


def test_generated_links_carry_measured_weights() -> None:
    cfg = _config()
    generated = [r for r in cfg["relationships"] if r["id"].startswith(("io_", "phys_"))]
    assert generated
    evidence_ids = {e["relationship_id"] for e in cfg["evidence"]}
    for rel in generated:
        assert 0 < rel["weight"] <= 1, rel["id"]
        assert rel["weight_unit"]
        assert rel["reference_period"]
        assert rel["id"] in evidence_ids, rel["id"]


def test_seed_relationships_sector_filter(mongo_db) -> None:
    from econet_worker.db.repos.relationships import RelationshipRepository

    cfg = _config()
    run_migrations(mongo_db)
    seed_relationships(mongo_db)
    repo = RelationshipRepository(mongo_db)
    for sector_id in ("manufacturing", "agri", "logistics"):
        got = repo.list_relationships(dataset_scope="LIVE", presentation_sector_id=sector_id)
        assert len(got) == _expected_for_sector(cfg, sector_id)
        assert all(sector_id in r["related_presentation_sector_ids"] for r in got)
