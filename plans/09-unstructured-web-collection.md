# Phase 09 — Unstructured Web Collection

## Status
COMPLETED

## Objective
Collect approved HTML table pages via direct HTTPS; Firecrawl stub disabled. No PDF/OCR/Gemini.

## Decision
Approach 2 (companion plan §13): `html_table` adapter + fixture tests; metadata-only excerpts; Firecrawl **DISABLED**.

## Implementation Summary
- `fetch_bytes` in [`worker/src/econet_worker/collectors/http_security.py`](../worker/src/econet_worker/collectors/http_security.py)
- [`html_table.py`](../worker/src/econet_worker/collectors/html_table.py) collect/parse
- [`firecrawl.py`](../worker/src/econet_worker/collectors/firecrawl.py) fail-closed stub
- Runner dispatch in [`runner.py`](../worker/src/econet_worker/collectors/runner.py)
- Source [`config/sources/html-demo-price-table.json`](../config/sources/html-demo-price-table.json) — `enabled: false`, `indicative_only`, DEMO scope
- Fixture [`worker/tests/fixtures/html/sample_price_table.html`](../worker/tests/fixtures/html/sample_price_table.html)
- Docs: [`docs/source-catalog/coverage.md`](../docs/source-catalog/coverage.md) Phase 09 section

## Acceptance
- [x] HTML parse tests (hash, missing cells flagged)
- [x] SSRF/allowlist (HTTPS + host)
- [x] Firecrawl DISABLED without env
- [x] Eurostat adapter unchanged
- [x] Live scrape optional; fixture-verified
- [x] `demo-v1.html` unchanged

## Verification Results
```bash
docker compose up -d worker mongodb
docker compose exec worker uv sync --extra dev
docker compose exec -e MONGODB_DATABASE=econet_stat_test worker uv run pytest -m "not integration"
docker compose exec worker uv run python -m econet_worker sources
```

## Final Status
COMPLETED