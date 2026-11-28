# Phase 08 — Initial Frontend Dashboard

## Status
COMPLETED

## Objective
API-driven catalog and sector workspace; EcoNet Stat Bulgarian UI; visual language aligned with `demo-v1.html` (file unchanged).

## Implementation Summary
- Dependencies: `@tanstack/react-query`, `recharts`
- Typed client: `frontend/src/api/client.ts`, `frontend/src/api/types.ts`
- Scope: `?scope=LIVE|DEMO` via `ScopeContext` + sticky `DatasetModeSwitch`
- Routes: `/` catalog, `/sectors/:id` workspace
- Components: `AppShell`, `DataStatus`, `SectorCatalog`, `SectorWorkspace`, KPI/history/source panels
- Formatters + `filterSectors` tests in `frontend/src/lib/format.test.ts`
- Path alias `@/*` in Vite + TS

## Prerequisite
Phase 07 Route Handlers present under `backend/src/app/api/v1/` (sectors, observations, coverage, freshness, sources).

## Acceptance
- [x] Catalog lists sectors from API with filters/search
- [x] Workspace: state KPIs, observation history chart, source block
- [x] LIVE/DEMO toggle affects API `scope` queries; DEMO chart badge
- [x] Missing values styled distinct from numeric zero
- [x] No topology/scenario/optimizer UI; no hardcoded economic stats
- [x] `demo-v1.html` unchanged

## Verification Results
```bash
cd frontend && npm run typecheck && npm run test && npm run lint && npm run build
docker compose build frontend backend && docker compose up -d
curl -s 'http://127.0.0.1:5173/api/v1/sectors' | head
curl -s 'http://127.0.0.1:5173/api/v1/observations?scope=LIVE&limit=2'
# Browser: http://127.0.0.1:5173/ → sector workspace
```

## Final Status
COMPLETED