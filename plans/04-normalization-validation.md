# Phase 04 — Normalization and Validation Engine

## Status
COMPLETED

## Objective
Shared ingestion contract: normalize → validate → publish or quarantine before live collection (Phase 05).

## References
Master plans Phase 04; [03-database-architecture.md](03-database-architecture.md); ADR 0002; `config/indicators/units.json`.

## Dependencies
Phases 02, 03.

## Scope
Pydantic `ObservationCandidate`, `ingest_candidate` pipeline, locale/unit rules, quarantine, `seed-demo` CLI, fixtures, integration tests.

## Out of Scope
Eurostat HTTP, scheduler, API, AI, `demo-v1.html` changes.

## Implementation Summary
- `worker/src/econet_worker/normalization/` — parse, units, pipeline
- `worker/src/econet_worker/validation/` — schemas, rules, outcomes
- `ingest_candidate` → publish / quarantine / unchanged via Phase 03 repos
- CLI `seed-demo` ingests `contracts/fixtures/candidate_demo_*.json` (DEMO only)

## Acceptance
- [x] Missing ≠ zero; missing without reason → quarantine
- [x] Unknown unit → quarantine
- [x] Valid path retains `source_locator` and conversion trace
- [x] Repeat ingest unchanged; value revision with warning flag
- [x] `seed-demo` idempotent
- [x] `demo-v1.html` unchanged

## Verification Results
```bash
docker compose build worker
docker compose exec worker uv sync --extra dev
docker compose exec -e MONGODB_DATABASE=econet_stat_test worker uv run pytest   # 23 passed, 1 skipped
docker compose exec worker uv run python -m econet_worker seed-demo   # ingested then unchanged on repeat
cd worker && uv run ruff check src tests
git status demo-v1.html   # unchanged
```

## Final Status
COMPLETED