# Phase 17 — Interactive Scenario Explorer

## Status
COMPLETED

## Objective
Integrate Phase 16 scenario APIs into the sector workspace with prototype-inspired layout (Approach C): controls, presets, impact chart, metrics table, topology effect highlights, debounced evaluate, Vitest + Playwright E2E.

## Approach
**Approach C** — demo-layout 4/12 controls beside 8/12 topology, full supporting components, E2E smoke, deviations doc. No optimizer, no hourly fabrication, no client-side E×P math. **Do not edit** `demo-v1.html`.

## Deviations vs demo-v1.html
| demo-v1 | Phase 17 |
|---------|----------|
| 3 sliders per sector, 16 trap/optimum presets | One template-driven slider from API bounds |
| `solveSystemOptimum()` | Omitted |
| Status pills / optimum badges | Coverage outcome from API only |
| Hourly load chart | Omitted |
| Fabricated `simulate()` KPIs | Scenario KPIs from POST evaluate only |
| Fixed 3-neighbor graph | Dynamic topology from API |

## Delivered
- `frontend/src/api/client.ts` — `postJson`, templates, evaluate
- `frontend/src/api/types.ts` — scenario types
- `frontend/src/lib/scenario.ts` + tests
- Components: `ScenarioExplorer`, `ScenarioControls`, `PresetCatalog`, `ImpactChart`, `MetricsTable`, `ScenarioKpiStrip`
- `TopologyGraph` effect highlights
- Playwright `e2e/scenario-manufacturing.spec.ts`

## Verification
- `npm run test` && `npm run typecheck` && `npm run lint` in frontend
- `npm run test:e2e` with Compose up (frontend :5173, backend healthy)
- DEMO `manufacturing` + `scope=DEMO`: −10% expenditure delta −15000 (fixture); UNKNOWN neighbor not shown as 0
- LIVE: empty templates reason, controls disabled
- `demo-v1.html` unchanged

## Screenshot checklist
- [x] Desktop: manufacturing DEMO workspace scenario block (controls + topology) — Playwright snapshot 2026-11-28
- [ ] Narrow viewport: stacked layout readable (manual)
- [ ] LIVE sector: honest empty/disable state (manual)

## Verification (2026-11-28)
- `npm run test`, `npm run lint`, `npm run typecheck`, `npm run build` — pass
- `npm run test:e2e` with Compose + `seed-registries` / `seed-demo` / `seed-relationships` / `seed-models`
- `demo-v1.html` untouched

## Final Status
COMPLETED