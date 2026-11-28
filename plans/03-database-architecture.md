# Phase 03 — MongoDB Architecture

## Status
COMPLETED

## Objective
Persist Phase 02 registries and establish observation revision / provenance foundations in MongoDB so later phases can publish validated data without inventing storage rules.

## References
- `/plans/00-master-project-plan.md` Phase 03
- `/plans/01-master-project-plan.md` Sections 5.1–5.3, 13 row 03
- `/plans/02-sector-indicator-registry.md`
- `/docs/decisions/0001-mongodb-replica-set.md`
- `/docs/decisions/0002-observation-identity-and-numeric.md`
- `config/` registries

## Current Repository State
Compose MongoDB `rs0` with `backend` (read) and `worker` (readWrite) on `econet_stat` and test DB `econet_stat_test`. Worker exposes `init-db`, `seed-registries`, `registry validate`, `health`. Backend read-only repositories under `backend/src/repositories/`.

## Dependencies
Phases 01 and 02.

## Scope
- Worker migration runner + `init-db` / `seed-registries` CLI
- Collections: registries, sources/subscriptions, `source_documents`, `observations`, `observation_quarantine`, `schema_migrations`, `audit_events`
- Indexes including partial unique on current observation revision
- Python write repositories (transactions on rs0)
- TypeScript read-only repositories with mandatory `published` filter
- ADR 0002 (identity hash + numeric policy)
- Integration tests against Compose MongoDB

## Out of Scope
Live Eurostat collection, normalization engine, relationships/models/jobs/AI collections, DEMO fixture seed, new API routes, frontend changes.

## Architecture and Decisions
| Decision | Choice |
|---|---|
| Migrations | Numbered Python modules under `worker/src/econet_worker/db/migrations/` → `schema_migrations` |
| Observation identity | SHA-256 canonical JSON (scope, source, dataset, activity, geo, indicator, frequency, period, dimensions) |
| Current revision | Unique `(dataset_scope, identity_hash, revision)` + partial unique where `is_current: true`; promote in transaction |
| Backend reads | `publication_status: published` only; quarantine collection never queried |
| Source documents | Metadata + `evidence_excerpt` ≤ 2048 chars |
| Numeric policy | BSON double for `value`; `original.value_text` as string (ADR 0002) |

## Implementation Tasks
- [x] Phase plan + ADR 0002
- [x] Migration `001_init_collections` + runner
- [x] `init-db` / `seed-registries` from `config/`
- [x] Python repos: observations, registries, source_documents, seed
- [x] Backend read-only sector/indicator/observation repos
- [x] Fixtures + integration tests
- [x] Compose: worker mounts `config/` + `contracts/`; Mongo users granted test DB roles

## Testing Strategy
- Worker: `docker compose exec -e MONGODB_DATABASE=econet_stat_test worker uv run pytest`
- Host: `uv run ruff check`, `npm run typecheck`, `npm run test` (backend)
- Acceptance: `init-db` twice (0 new migrations), `seed-registries` (8 presentation sectors)

## Acceptance Criteria
- [x] `init-db` idempotent; indexes present
- [x] Seed upserts Phase 02 registries
- [x] Duplicate `is_current` rejected; revision history readable
- [x] Oversized source excerpt rejected
- [x] Backend published filter unit-tested
- [x] No live ingestion; `demo-v1.html` unchanged

## Security Considerations
Worker write / backend read URIs unchanged; published filter mandatory in backend repos; no raw document bodies in Mongo.

## Risks and Limitations
Single-node rs0 transaction retries; backend write denial test skipped unless `MONGODB_BACKEND_URI` provided in pytest env.

## Verification Results
```bash
docker compose run --rm mongodb-init   # grants worker/backend roles on econet_stat_test
docker compose build worker
docker compose exec worker uv sync --extra dev
docker compose exec -e MONGODB_DATABASE=econet_stat_test worker uv run pytest   # 10 passed, 1 skipped
docker compose exec worker uv run python -m econet_worker init-db   # migrations_applied: 0 (second run)
docker compose exec worker uv run python -m econet_worker seed-registries   # 8 presentation_sectors
cd worker && uv run ruff check src tests
cd backend && npm run typecheck && npm run test   # 2 files, 2 tests
git status demo-v1.html   # unchanged (not modified)
```

## Final Status
COMPLETED