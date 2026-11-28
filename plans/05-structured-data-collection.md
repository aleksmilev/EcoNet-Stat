# Phase 05 — Official Structured Data Collection

## Status
COMPLETED

## Objective
First LIVE ingestion from Eurostat `nrg_pc_205` via HTTPX adapter into Phase 04 pipeline.

## Dependencies
Phases 03, 04.

## Scope
HTTPX collector, JSON-stat parser, HTTP allowlist/size limits, `sources` + `collect` CLI, Path A enabled; Path B blocked.

## Out of Scope
Scheduler, Path B, AI, Firecrawl.

## Implementation Summary
- `worker/src/econet_worker/collectors/` — `http_security`, `eurostat_jsonstat`, `runner`
- MVP slice band `MWH20-499`, metadata-only `source_documents`
- Config: `eurostat-nrg_pc_205` `enabled: true`

## Acceptance
- [x] Mocked parse + idempotent collect tests
- [x] Live collect published LIVE observation (2026-11-28: 0.1890 EUR/kWh → EUR/MWh)
- [x] Replay → `unchanged: 1`
- [x] Blocked source refused
- [x] `demo-v1.html` unchanged

## Verification Results
```bash
docker compose build worker
docker compose exec worker uv sync --extra dev
docker compose exec -e MONGODB_DATABASE=econet_stat_test worker uv run pytest -m "not integration"   # 28 passed
docker compose exec worker uv run python -m econet_worker collect --source eurostat-nrg_pc_205   # validated: 1
docker compose exec worker uv run python -m econet_worker collect --source eurostat-nrg_pc_205   # unchanged: 1
git status demo-v1.html   # unchanged
```

## Final Status
COMPLETED