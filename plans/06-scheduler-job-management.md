# Phase 06 — Scheduler and Job Management

## Status
COMPLETED

## Objective
Autonomous scheduled collection via Mongo `collection_jobs`, APScheduler enqueue, single-slot claim/lease loop calling Phase 05 `run_collect`.

## Dependencies
Phase 05.

## Implementation Summary
- Migration `002_collection_jobs` + `scheduler_state`
- `worker/src/econet_worker/jobs/` — repository, executor, scheduler, loop
- CLI: `run`, `jobs list|replay`, `scheduler pause|resume`
- Docker CMD → `econet_worker run`

## Acceptance
- [x] Lease exclusivity + expiry reclaim tests
- [x] Idempotent enqueue / coalesce
- [x] Dead-letter replay
- [x] Startup enqueue + execute collect (mocked test)
- [x] Scheduler pause blocks enqueue
- [x] `demo-v1.html` unchanged

## Verification Results
```bash
docker compose build worker
docker compose exec worker uv sync --extra dev
docker compose exec worker uv run python -m econet_worker init-db
docker compose exec -e MONGODB_DATABASE=econet_stat_test worker uv run pytest -m "not integration"   # 36 passed
uv run ruff check src tests
```

## Final Status
COMPLETED