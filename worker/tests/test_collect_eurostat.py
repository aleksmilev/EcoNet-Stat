import json
from datetime import UTC, datetime

import pytest

from econet_worker.collectors import eurostat_jsonstat
from econet_worker.collectors.base import CollectionResult
from econet_worker.collectors.http_security import HttpSecurityError, assert_url_allowed
from econet_worker.collectors.runner import run_collect
from econet_worker.collectors.sources import get_source_config
from econet_worker.db.migrations.runner import run_migrations
from econet_worker.normalization.pipeline import ingest_candidate
from econet_worker.registry.paths import repo_root
from econet_worker.validation.outcomes import IngestOutcome


def _fixture_payload() -> dict:
    path = repo_root() / "contracts" / "fixtures" / "eurostat_nrg_pc_205_response.json"
    return json.loads(path.read_text(encoding="utf-8"))


def _collection_result(payload: dict | None = None) -> CollectionResult:
    body = payload or _fixture_payload()
    import hashlib

    raw = json.dumps(body, sort_keys=True, separators=(",", ":")).encode()
    return CollectionResult(
        source_id="eurostat-nrg_pc_205",
        url="https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205",
        status_code=200,
        content_hash=hashlib.sha256(raw).hexdigest(),
        payload=body,
        retrieved_at=datetime(2026, 11, 28, 12, 0, tzinfo=UTC),
    )


def test_parse_jsonstat_fixture() -> None:
    source = get_source_config("eurostat-nrg_pc_205")
    result = _collection_result()
    candidates = eurostat_jsonstat.parse_nrg_pc_205(result, source)
    assert len(candidates) == 1
    cand = candidates[0]
    assert cand.dataset_scope == "LIVE"
    assert cand.indicator_id == "electricity_price"
    assert float(cand.original.value_text or "0") == pytest.approx(0.1890)
    assert cand.period.start == "2026-01-01"


def test_http_blocks_non_allowlist() -> None:
    with pytest.raises(HttpSecurityError):
        assert_url_allowed("https://example.com/x", ["ec.europa.eu"])


def test_blocked_source_refused(mongo_db) -> None:
    run_migrations(mongo_db)
    with pytest.raises(RuntimeError, match="blocked"):
        run_collect(mongo_db, "eurostat-env_ac_pefasu", force=True)


def test_collect_idempotent_with_mock(mongo_db, monkeypatch) -> None:
    run_migrations(mongo_db)
    source = get_source_config("eurostat-nrg_pc_205")
    result = _collection_result()

    def fake_collect(_source: dict) -> CollectionResult:
        return result

    monkeypatch.setattr(eurostat_jsonstat, "collect_source_config", fake_collect)
    first = run_collect(mongo_db, source["id"], force=True)
    assert first.validated == 1
    second = run_collect(mongo_db, source["id"], force=True)
    assert second.unchanged == 1
    assert mongo_db["observations"].count_documents({"dataset_scope": "LIVE"}) == 1


def test_ingest_retains_source_locator(mongo_db) -> None:
    run_migrations(mongo_db)
    source = get_source_config("eurostat-nrg_pc_205")
    candidate = eurostat_jsonstat.parse_nrg_pc_205(_collection_result(), source)[0]
    outcome = ingest_candidate(mongo_db, candidate)
    assert outcome.outcome == IngestOutcome.VALIDATED
    assert outcome.observation is not None
    assert outcome.observation["source_locator"]["url"].startswith("https://ec.europa.eu")


@pytest.mark.integration
def test_live_eurostat_smoke(mongo_db) -> None:
    run_migrations(mongo_db)
    try:
        summary = run_collect(mongo_db, "eurostat-nrg_pc_205", force=True)
    except RuntimeError:
        pytest.skip("Eurostat unreachable")
    assert summary.candidates >= 1
    assert summary.validated + summary.unchanged >= 1