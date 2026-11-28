from __future__ import annotations

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.normalization.simulation_ingest import ingest_simulation_candidate
from econet_worker.validation.outcomes import IngestOutcome
from econet_worker.validation.simulation_schemas import (
    MetricTripleModel,
    NeighborEffectCandidate,
    PresetCandidate,
    SectorParamsModel,
)


def test_ingest_preset_ok(mongo_db):
    run_migrations(mongo_db)
    cand = PresetCandidate(
        id="agri-trap-test",
        sector_id="agri",
        badge="Test",
        status_type="danger",
        title="Test trap",
        summary="Summary",
        params=SectorParamsModel(energyCut=30, costCut=30, co2Cut=25, sync=15),
        tags=["t"],
        source_id="test",
    )
    outcome = ingest_simulation_candidate(mongo_db, cand)
    assert outcome == IngestOutcome.VALIDATED
    doc = mongo_db["simulation_presets"].find_one({"id": "agri-trap-test"})
    assert doc is not None
    assert doc["params"]["sync"] == 15


def test_gemini_neighbor_quarantine_without_evidence(mongo_db):
    run_migrations(mongo_db)
    cand = NeighborEffectCandidate(
        sector_id="agri",
        neighbor_id="rel-9",
        code="GRID",
        title="Grid",
        scope="test",
        spill=MetricTripleModel(energy=1, cost=1, co2=1),
        benefit=MetricTripleModel(energy=-1, cost=-1, co2=-1),
        good_footer="g",
        bad_footer="b",
        formula="f",
        source_id="simulation-gemini",
        evidence_excerpt=None,
    )
    outcome = ingest_simulation_candidate(mongo_db, cand)
    assert outcome == IngestOutcome.QUARANTINED
    q = mongo_db["observation_quarantine"].find_one({"candidate_kind": "simulation"})
    assert q is not None
