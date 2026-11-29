import json
from collections import Counter

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed import seed_registries
from econet_worker.db.seed_simulation import seed_simulation
from econet_worker.registry.paths import config_dir
from econet_worker.validation.simulation_schemas import NeighborEffectCandidate


def _effects() -> list[dict]:
    path = config_dir() / "simulation" / "neighbor_effects.json"
    return json.loads(path.read_text(encoding="utf-8"))["effects"]


def test_neighbor_registry_is_evidence_based() -> None:
    effects = _effects()
    for doc in effects:
        cand = NeighborEffectCandidate.model_validate(doc)
        assert cand.linkage is not None and cand.linkage.basis, doc["id"]
        assert cand.direction in {"upstream", "downstream", "physical"}
    per_sector = Counter(doc["sector_id"] for doc in effects)
    assert len(per_sector) == 8
    # Link counts come from measured flows, so sectors must not share one fixed count.
    assert len(set(per_sector.values())) > 1
    for sector_id in per_sector:
        ranks = sorted(d["rank"] for d in effects if d["sector_id"] == sector_id)
        assert ranks == list(range(1, len(ranks) + 1)), sector_id


def test_seed_simulation_replaces_neighbor_set(mongo_db) -> None:
    run_migrations(mongo_db)
    seed_registries(mongo_db)
    mongo_db["simulation_neighbor_effects"].insert_one(
        {"id": "agri_rel-1", "sector_id": "agri", "neighbor_id": "rel-1", "dataset_scope": "LIVE"},
    )
    counts = seed_simulation(mongo_db)
    effects = _effects()
    assert counts["simulation_neighbor_effects"] == len(effects)
    assert mongo_db["simulation_neighbor_effects"].find_one({"id": "agri_rel-1"}) is None
    assert mongo_db["simulation_neighbor_effects"].count_documents({"dataset_scope": "LIVE"}) == len(effects)
    stored = mongo_db["simulation_neighbor_effects"].find_one({"id": effects[0]["id"]})
    assert stored["linkage"]["weight"] == effects[0]["linkage"]["weight"]
