from __future__ import annotations

import hashlib
from datetime import UTC, datetime
from pathlib import Path

import pytest

from econet_worker.collectors import html_table
from econet_worker.collectors.base import CollectionResult
from econet_worker.collectors.firecrawl import collect_source_config as firecrawl_collect
from econet_worker.collectors.http_security import HttpSecurityError, assert_url_allowed
from econet_worker.collectors.sources import get_source_config
from econet_worker.db.migrations.runner import run_migrations
from econet_worker.normalization.pipeline import ingest_candidate
from econet_worker.validation.outcomes import IngestOutcome


def _fixture_html() -> str:
    path = Path(__file__).parent / "fixtures" / "html" / "sample_price_table.html"
    return path.read_text(encoding="utf-8")


def _html_result(html: str | None = None) -> CollectionResult:
    body = (html or _fixture_html()).encode("utf-8")
    source = get_source_config("html-demo-price-table")
    return CollectionResult(
        source_id=source["id"],
        url=source["url"],
        status_code=200,
        content_hash=hashlib.sha256(body).hexdigest(),
        payload={"html": html or _fixture_html(), "text": "fixture"},
        retrieved_at=datetime(2026, 11, 28, 12, 0, tzinfo=UTC),
    )


def test_parse_html_fixture_rows() -> None:
    source = get_source_config("html-demo-price-table")
    candidates = html_table.parse_html_table(_html_result(), source)
    assert len(candidates) == 2
    assert candidates[0].dataset_scope == "DEMO"
    assert candidates[0].value == pytest.approx(210.5)
    assert candidates[0].period.start == "2026-01-01"
    assert candidates[1].value is None
    assert candidates[1].missing_reason == "NOT_REPORTED"
    assert candidates[1].original.value_text == "—"
    assert "html_missing_cell" in candidates[1].quality_flags


def test_http_blocks_http_scheme() -> None:
    with pytest.raises(HttpSecurityError):
        assert_url_allowed("http://www.eea.europa.eu/x", ["www.eea.europa.eu"])


def test_firecrawl_disabled(monkeypatch) -> None:
    monkeypatch.delenv("FIRECRAWL_ENABLED", raising=False)
    with pytest.raises(RuntimeError, match="DISABLED"):
        firecrawl_collect({"id": "x", "adapter": "firecrawl"})


def test_html_collect_mocked(monkeypatch) -> None:
    source = get_source_config("html-demo-price-table")
    html = _fixture_html()

    def fake_fetch(*_args, **_kwargs) -> tuple[bytes, int, dict[str, str]]:
        return html.encode("utf-8"), 200, {}

    monkeypatch.setattr(html_table, "fetch_bytes", fake_fetch)
    result = html_table.collect_source_config(source)
    assert result.content_hash
    assert "indicative-price-table" in result.payload["html"]
    candidates = html_table.parse_html_table(result, source)
    assert len(candidates) == 2


def test_ingest_demo_html_candidate(mongo_db) -> None:
    run_migrations(mongo_db)
    source = get_source_config("html-demo-price-table")
    candidate = html_table.parse_html_table(_html_result(), source)[0]
    outcome = ingest_candidate(mongo_db, candidate)
    assert outcome.outcome in (IngestOutcome.VALIDATED, IngestOutcome.VALIDATED_WITH_WARNING)
    assert mongo_db["observations"].count_documents({"dataset_scope": "DEMO"}) >= 1


def test_runner_refuses_indicative_force(mongo_db) -> None:
    run_migrations(mongo_db)
    from econet_worker.collectors.runner import run_collect

    with pytest.raises(RuntimeError, match="verified"):
        run_collect(mongo_db, "html-demo-price-table", force=True)


def test_eurostat_still_json_only_path() -> None:
    """Eurostat config keeps json-stat adapter — no html_table dispatch."""
    source = get_source_config("eurostat-nrg_pc_205")
    assert source["adapter"] == "eurostat_jsonstat"


def test_source_config_registered() -> None:
    assert get_source_config("html-demo-price-table")["adapter"] == "html_table"

def test_html_cell_parsing_uses_locale_and_registered_reasons() -> None:
    assert html_table._parse_float_or_missing("1 234,5", "bg") == (1234.5, None, "reported")
    assert html_table._parse_float_or_missing("-", "en") == (None, "NOT_REPORTED", "missing")
    assert html_table._parse_float_or_missing("", "en") == (None, "NOT_REPORTED", "missing")
    # Ambiguous text is left unparsed so the pipeline quarantines it rather than guessing.
    assert html_table._parse_float_or_missing("1.234,5", "en") == (None, None, "reported")


def test_ingest_html_missing_cell_published_as_null(mongo_db) -> None:
    run_migrations(mongo_db)
    source = get_source_config("html-demo-price-table")
    candidate = html_table.parse_html_table(_html_result(), source)[1]
    outcome = ingest_candidate(mongo_db, candidate)
    assert outcome.outcome in (IngestOutcome.VALIDATED, IngestOutcome.VALIDATED_WITH_WARNING)
    assert outcome.observation is not None
    assert outcome.observation["value"] is None
    assert outcome.observation["missing_reason"] == "NOT_REPORTED"
