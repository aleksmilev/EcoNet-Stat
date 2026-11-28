# EcoNet Stat — AI Usage Log: Implementation Revision 2

**Dates:** 28–29 November 2026 (Europe/Sofia)  
**AI tool:** Cursor (agent / Composer, Grok and related models per task)  
**Scope:** Post–Phase 18 product polish after [`05-implementation-rev-1.md`](05-implementation-rev-1.md): research-backed DEMO presentation seed, React UI parity with `demo-v1.html` burden-shift story, removal of LIVE/DEMO UI chrome, and a **dynamic DEMO simulation registry** (Mongo → API → frontend) with collectors/Gemini Workflow C hooks.

No autonomous Git commits (owner commits). Cursor plan files under `.cursor/plans/` were not edited when executing approved plans.

## Workflow used

1. Owner: seed / UI / “make dynamic” requests; approve Cursor plan for the simulation pipeline.
2. Agent: implement, smoke against Compose, suggest commit messages; create this audit on request.
3. Owner: local verify, commit, push.

## Owner prompts (this revision)

| # | Prompt (summary / verbatim where short) | Outcome |
|---|-------------------------------------------|---------|
| 1 | Is the app running? / Stop it | Stack status / stop guidance |
| 2 | Prepare dump data from research → seed all sectors | `contracts/fixtures/demo_presentation_catalog.json`, `seed-demo`, mappings/relationships expansion; later committed as presentation seed |
| 3 | Commit message? | Suggested message only (owner commits) |
| 4 | Remove LIVE/DEMO — regular data | Fixed `APP_DATASET_SCOPE` DEMO; removed `DatasetModeSwitch` / toggle chrome |
| 5 | Compare demo-v1 vs React; redo to match burden-shift demo | Pixel/behavior port: catalog, workspace, topology, presets, hourly/annual charts |
| 6 | Static or API/DB? → Make dynamic (DB/API/collectors/scrapers/AI) | Plan: DEMO simulation registry (not inventing official hourly national meters) |
| 7 | Implement attached Dynamic simulation data pipeline plan | `config/demo/`, migration `008`, `seed-simulation`, `/api/v1/simulation/*`, frontend wired to APIs, Workflow C + candidate ingest, CO₂ DEMO series |
| 8 | Give me a commit message and make AI audit `06-implementation-rev-2.md` | This file + suggested commit message |

## Deliverables (rev 2)

### A. Presentation DEMO data

- Expanded seed via ingest: eight presentation sectors, 2020–2025 semi-annual price/consumption/expenditure; annual `co2_direct` from consumption × intensity factors in the catalog.
- Relationships / models aligned to presentation sector IDs; PEFA LIVE consumption remains blocked (documented).

### B. UI parity (demo-v1 burden-shift)

- React catalog + workspace: three criteria (energy / cost / CO₂), sync slider, neighbor spill/benefit, presets, topology, impact bars, hourly and annual/monthly views.
- Thin badges still use existing read APIs (sectors, freshness, topology counts).
- No LIVE/DEMO product toggle.

### C. Dynamic simulation pipeline

| Layer | Artifacts |
|-------|-----------|
| Config | `config/demo/{sector_profiles,neighbor_effects,presets,hourly_templates}.json` |
| DB | Migration `008_simulation_registry`; collections `simulation_*`; CLI `seed-simulation` in `scripts/seed-all.sh` |
| API | `GET/POST` under `/api/v1/simulation/` (DEMO-scoped); TS evaluate port + golden fixture `contracts/fixtures/simulation_evaluate_golden.json` |
| Frontend | `SimulationContext` + React Query against simulation APIs; runtime dependency on `frontend/src/demo/engine.js` removed (file kept as oracle) |
| Collect / AI | Simulation candidate schemas + `ingest_simulation_candidate` / quarantine; Gemini **Workflow C** (`workflow_c` / `schema_c` / `client_c`); optional after HTML/Gemini extract when `simulation_registry` is set |

## Verification performed (agent)

- Golden tests: backend `src/lib/simulation/evaluate.test.ts` (8 sectors × default/trap/opt).
- `./scripts/seed-all.sh` including `seed-simulation`.
- API smoke: sectors=8; manufacturing evaluate `totalEnergy=-411`, `neighborsEnergy=-51`, `allClean`; annual focal matches engine oracle; hourly 24 points.
- Worker `tests/test_simulation_ingest.py` (quarantine without evidence); test DB isolation hardened in `worker/tests/conftest.py`.
- Frontend typecheck; UI `http://127.0.0.1:5173/` → 200 with API-wired `SimulationContext`.

```bash
./scripts/seed-all.sh
# then open http://127.0.0.1:5173/ — catalog + manufacturing workspace
```

## AI-generated vs human-owned

| Area | AI-assisted | Owner |
|------|-------------|--------|
| Simulation registry, APIs, UI wiring, Workflow C | Primary author in Cursor | Review, test, commit |
| DEMO catalog intensities / research scaling | Drafted from prior research notes | Confirm presentation disclaimer |
| Commit history | Suggested messages | Commits and pushes |
| `demo-v1.html` | Design reference; treat as owner-controlled | Do not rely on AI edits for presentation HTML |

## Known limitations (rev 2)

- Product UI remains **DEMO-scoped** (no LIVE toggle).
- Hourly loads are **`presentation_template`** shapes only — not official national meters.
- LIVE CO₂ / PEFA consumption still blocked or unverified where sources lack usable slices.
- Gemini Workflow C is off unless `GEMINI_ENABLED` and budgets allow; bad candidates go to quarantine.
- Worker image does not bind-mount `worker/src` — rebuild worker after Python changes; pytest must use `econet_stat_test` (not wipe DEMO).

## Relation to earlier audits

- [`05-implementation-rev-1.md`](05-implementation-rev-1.md) — Phases 01–18 foundation  
- This log (**rev 2**) — presentation seed + demo-v1 React parity + DB-backed simulation pipeline  

## Session audit request

**Prompt:**
> Give me a commit message and make AI audit file named "06-implementation-rev-2.md"

**AI response summary:** Wrote this audit, indexed it in `/AI-USAGE.md`, and supplied a suggested commit message for the uncommitted rev-2 changes.

**Files affected:** `ai-audit/06-implementation-rev-2.md`, `AI-USAGE.md` (plus the implementation trees listed above when the owner commits).

**Human review / tests:** Pending owner review and commit.
