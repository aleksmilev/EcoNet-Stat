# Phase 11 — Structural Economic Relationships

## Status
COMPLETED

## Objective
Evidence-backed DEMO structural edges; read API; FIGARO deferred.

## Decision
Minimal DEMO-only config seed (`config/relationships/demo_edges.json`); LIVE relationships empty until verified evidence exists.

## Implementation Summary
- Schema: `contracts/json-schema/relationships.schema.json`
- Migration `004_relationships`
- Worker: `seed-relationships` CLI
- Backend: `GET /api/v1/relationships`, `GET /api/v1/relationships/{id}/evidence`
- 3 DEMO edges, evidence, one accounting measurement note

## Acceptance
- [x] DEMO ≥2 edges with evidence; null weight preserved
- [x] LIVE empty
- [x] `scenario_supported: false` on seeded edges
- [x] Scope isolation
- [x] No FIGARO
- [x] `demo-v1.html` unchanged

## Verification Results
```bash
docker compose exec worker uv run python -m econet_worker registry validate
docker compose exec worker uv run python -m econet_worker seed-relationships
docker compose exec -e MONGODB_DATABASE=econet_stat_test worker uv run pytest -m "not integration and not gemini_live"
cd backend && npm run test
curl 'http://127.0.0.1:5173/api/v1/relationships?scope=LIVE'
curl 'http://127.0.0.1:5173/api/v1/relationships?scope=DEMO&sector_id=manufacturing'
```

## Final Status
COMPLETED — FIGARO deferred to post-hackathon