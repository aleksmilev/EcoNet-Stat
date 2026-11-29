from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime
from pathlib import Path

import pytest

from econet_worker.collectors.base import CollectionResult
from econet_worker.collectors.sources import get_source_config
from econet_worker.db.migrations.runner import run_migrations
from econet_worker.gemini import workflow_a
from econet_worker.gemini.client import MockExtractionClient, set_extraction_client
from econet_worker.gemini.config import gemini_enabled
from econet_worker.gemini.schema import ExtractionResponse
from econet_worker.normalization.pipeline import ingest_candidate
from econet_worker.validation.outcomes import IngestOutcome


def _fixture_html() -> str:
    path = Path(__file__).parent / "fixtures" / "html" / "sample_price_table.html"
    return path.read_text(encoding="utf-8")


def _load_gemini_fixture(name: str) -> ExtractionResponse:
    path = Path(__file__).parent / "fixtures" / "gemini" / name
    return ExtractionResponse.model_validate(json.loads(path.read_text(encoding="utf-8")))


def _html_result() -> CollectionResult:
    html = _fixture_html()
    source = get_source_config("html-gemini-price-extract")
    body = html.encode()
    return CollectionResult(
        source_id=source["id"],
        url=source["url"],
        status_code=200,
        content_hash=hashlib.sha256(body).hexdigest(),
        payload={"html": html, "text": html},
        retrieved_at=datetime(2026, 11, 28, 12, 0, tzinfo=UTC),
    )


@pytest.fixture()
def gemini_env_enabled(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("GEMINI_ENABLED", "true")
    monkeypatch.setenv("GEMINI_API_KEY", "test-key")
    monkeypatch.setenv("GEMINI_EXTRACTION_MODEL", "gemini-2.0-flash")
    monkeypatch.setenv("GEMINI_MONTHLY_BUDGET_USD", "5")
    monkeypatch.setenv("GEMINI_MAX_REQUESTS_PER_DAY", "10")


def test_gemini_disabled_by_default(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("GEMINI_ENABLED", raising=False)
    monkeypatch.delenv("GEMINI_API_KEY", raising=False)
    assert gemini_enabled() is False


def test_workflow_disabled_raises(mongo_db, monkeypatch: pytest.MonkeyPatch) -> None:
    run_migrations(mongo_db)
    monkeypatch.delenv("GEMINI_ENABLED", raising=False)
    source = get_source_config("html-gemini-price-extract")
    with pytest.raises(RuntimeError, match="DISABLED"):
        workflow_a.extract_candidates(mongo_db, source, _html_result())


def test_valid_extraction_ingests(mongo_db, gemini_env_enabled) -> None:
    run_migrations(mongo_db)
    set_extraction_client(MockExtractionClient(_load_gemini_fixture("valid_extraction.json")))
    source = get_source_config("html-gemini-price-extract")
    candidates = workflow_a.extract_candidates(mongo_db, source, _html_result())
    assert len(candidates) == 1
    outcome = ingest_candidate(mongo_db, candidates[0])
    assert outcome.outcome in (IngestOutcome.VALIDATED, IngestOutcome.VALIDATED_WITH_WARNING)
    assert mongo_db["ai_runs"].count_documents({}) == 1


def test_invalid_excerpt_quarantines(mongo_db, gemini_env_enabled) -> None:
    run_migrations(mongo_db)
    set_extraction_client(MockExtractionClient(_load_gemini_fixture("invalid_extraction.json")))
    source = get_source_config("html-gemini-price-extract")
    candidates = workflow_a.extract_candidates(mongo_db, source, _html_result())
    outcome = ingest_candidate(mongo_db, candidates[0])
    assert outcome.outcome == IngestOutcome.QUARANTINED


def test_eurostat_never_uses_gemini_adapter() -> None:
    source = get_source_config("eurostat-nrg_pc_205")
    assert source["adapter"] == "eurostat_jsonstat"


@pytest.mark.gemini_live
def test_live_gemini_smoke(mongo_db, gemini_env_enabled) -> None:
    if not gemini_enabled():
        pytest.skip("Gemini not configured")
    api_key = __import__("os").environ.get("GEMINI_API_KEY", "")
    if not api_key or api_key == "test-key":
        pytest.skip("real GEMINI_API_KEY required")
    run_migrations(mongo_db)
    set_extraction_client(None)  # use live client
    source = get_source_config("html-gemini-price-extract")
    try:
        workflow_a.extract_candidates(mongo_db, source, _html_result())
    except RuntimeError as exc:
        pytest.skip(f"live Gemini unavailable: {exc}")

def _obs(**overrides):
    from econet_worker.gemini.schema import ExtractedObservation

    base = _load_gemini_fixture("valid_extraction.json").observations[0].model_dump()
    base.update(overrides)
    return ExtractedObservation.model_validate(base)


@pytest.mark.parametrize(
    ("overrides", "reason"),
    [
        ({}, None),
        # Excerpt present in source but the claimed number is not in it (old substring hole).
        ({"original_value_text": "999", "evidence_excerpt": "2026"}, "value_not_in_excerpt"),
        # "210.5" is a prefix of "210.50" in the source but not a standalone number match.
        ({"original_value_text": "210", "evidence_excerpt": "210.50"}, "value_not_in_excerpt"),
        ({"reference_period": "2026-S2"}, "period_not_near_value"),
        ({"original_unit": "GWh"}, "unit_not_in_source"),
        ({"original_unit": None}, "unit_missing"),
        ({"indicator_id": "electricity_consumption"}, "indicator_not_in_source_mapping"),
        ({"activity_id": "nace_rev2_F"}, "activity_not_in_source_mapping"),
        ({"geo": "RO"}, "geo_mismatch"),
    ],
)
def test_verify_extraction_requires_full_association(overrides, reason) -> None:
    from econet_worker.gemini.evidence import verify_extraction

    source = get_source_config("html-gemini-price-extract")
    segment = _fixture_html()
    got = verify_extraction(
        segment, _obs(**overrides), mapping=source["indicator_mappings"][0], expected_geo="BG"
    )
    assert got == reason
