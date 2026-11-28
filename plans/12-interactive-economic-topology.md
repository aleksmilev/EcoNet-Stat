# Phase 12 — Interactive Economic Topology

## Status
COMPLETED

## Objective
Ship plan-aligned minimal D3 topology in the sector workspace: `GET /api/v1/topology` built from seeded relationships, inspector with evidence fetch, DEMO manufacturing graph, LIVE honest empty state. Preserve EcoNet visual language (emerald/zinc); **do not** copy scenario simulation chrome from `demo-v1.html` and **do not** edit that file.

## Approach
**Approach 1 — minimal D3:** static SVG layout (focal center, neighbors split left/right with dynamic vertical spacing), Bezier edges, keyboard-accessible edge list, null `weight` shown as em dash / dashed stroke (never as zero).

## Deviations vs demo-v1.html
| demo-v1 | Phase 12 |
|---------|----------|
| Scenario colors, flow animation, optimizer | Omitted by design |
| Fixed neighbor slots | Variable count from API |
| Inline formulas | API descriptions + evidence only |

## Delivered
- `backend/src/repositories/topology.ts` — `buildTopologyGraph`, `endpointNodeId`
- `backend/src/app/api/v1/topology/route.ts`
- `backend/src/app/api/v1/relationships/route.ts`, `[id]/evidence/route.ts`
- OpenAPI paths already in `contracts/openapi/v1.yaml`
- Frontend: `d3`, `TopologyGraph.tsx`, `RelationshipInspector.tsx`, sector workspace section **Топология**
- Tests: `topology.test.ts` (backend + frontend formatters)

## Verification
- `npm run test` in frontend (pass)
- Backend unit tests for topology helpers (run in CI / local with vitest)
- With Compose + `seed-relationships`: `GET /api/v1/topology?scope=DEMO&sector_id=manufacturing` returns ≥1 edge
- LIVE manufacturing: empty edges + UI copy
- `demo-v1.html` unchanged

## Final Status
COMPLETED