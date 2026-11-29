import copy
import json

import pytest
from pydantic import ValidationError

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.repos.observations import ObservationRepository
from econet_worker.normalization.pipeline import ingest_candidate
from econet_worker.registry.paths import repo_root
from econet_worker.validation.outcomes import IngestOutcome
from econet_worker.validation.schemas import ObservationCandidate


def _fixture(name: str) -> ObservationCandidate:
    path = repo_root() / "contracts" / "fixtures" / name
    return ObservationCandidate.model_validate(json.loads(path.read_text(encoding="utf-8")))


def test_ingest_price_publishes(mongo_db) -> None:
    run_migrations(mongo_db)
    candidate = _fixture("candidate_electricity_price.json")
    result = ingest_candidate(mongo_db, candidate)
    assert result.outcome == IngestOutcome.VALIDATED
    assert result.observation is not None
    assert result.observation["value"] == pytest.approx(164.4)
    assert result.observation["source_locator"]["url"].startswith("https://")
    assert result.observation["dataset_scope"] == "LIVE"


def test_repeat_ingest_unchanged(mongo_db) -> None:
    run_migrations(mongo_db)
    candidate = _fixture("candidate_electricity_price.json")
    ingest_candidate(mongo_db, candidate)
    second = ingest_candidate(mongo_db, candidate)
    assert second.outcome == IngestOutcome.UNCHANGED
    assert mongo_db["observations"].count_documents({"dataset_scope": "LIVE"}) == 1


def test_quarantine_unknown_unit(mongo_db) -> None:
    run_migrations(mongo_db)
    candidate = _fixture("candidate_quarantine_unknown_unit.json")
    result = ingest_candidate(mongo_db, candidate)
    assert result.outcome == IngestOutcome.QUARANTINED
    assert mongo_db["observation_quarantine"].count_documents({}) >= 1


def test_repeated_quarantine_does_not_collide(mongo_db) -> None:
    """Regression: unique index on observation_quarantine.id used to reject the 2nd row."""
    run_migrations(mongo_db)
    candidate = _fixture("candidate_quarantine_unknown_unit.json")
    results = [ingest_candidate(mongo_db, candidate) for _ in range(3)]
    assert all(r.outcome == IngestOutcome.QUARANTINED for r in results)
    assert mongo_db["observation_quarantine"].count_documents({}) == 3


def test_missing_not_zero(mongo_db) -> None:
    run_migrations(mongo_db)
    candidate = _fixture("candidate_missing_with_reason.json")
    result = ingest_candidate(mongo_db, candidate)
    assert result.outcome == IngestOutcome.VALIDATED
    assert result.observation is not None
    assert result.observation["value"] is None
    assert result.observation["missing_reason"] == "NOT_REPORTED"
    assert result.observation.get("value") != 0.0


def test_revision_on_value_change(mongo_db) -> None:
    run_migrations(mongo_db)
    candidate = _fixture("candidate_electricity_price.json")
    first = ingest_candidate(mongo_db, candidate)
    assert first.observation is not None
    identity = first.observation["identity_hash"]

    revised = copy.deepcopy(candidate)
    revised.original.value_text = "0.2466"
    second = ingest_candidate(mongo_db, revised)
    assert second.outcome == IngestOutcome.VALIDATED_WITH_WARNING
    repo = ObservationRepository(mongo_db)
    assert len(repo.list_revisions("LIVE", identity)) == 2


def test_quarantine_missing_reason(mongo_db) -> None:
    run_migrations(mongo_db)
    candidate = _fixture("candidate_missing_with_reason.json")
    bad = candidate.model_copy(update={"missing_reason": None, "value": None, "original": {"value_text": None, "unit": None}})
    result = ingest_candidate(mongo_db, bad)
    assert result.outcome == IngestOutcome.QUARANTINED


def test_demo_scope_rejected() -> None:
    path = repo_root() / "contracts" / "fixtures" / "candidate_electricity_price.json"
    raw = json.loads(path.read_text(encoding="utf-8"))
    raw["dataset_scope"] = "DEMO"
    with pytest.raises(ValidationError):
        ObservationCandidate.model_validate(raw)
