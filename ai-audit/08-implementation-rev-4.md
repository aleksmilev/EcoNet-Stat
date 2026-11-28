# EcoNet Stat — AI Usage Log: Implementation Revision 4

**Dates:** 29 November 2026 (Europe/Sofia)  
**AI tool:** Claude Code (Claude Opus 5.5 for the review and fixes; Claude Haiku 5.5 for this audit entry), with read-only parallel review subagents  
**Scope:** Full-project review against the plans and earlier AI audits (infrastructure, data collection, AI/models/statistics, backend API, frontend), followed by implementation of the critical findings. Continues after [`07-implementation-rev-3.md`](07-implementation-rev-3.md).

No autonomous Git commits (owner commits). Plan files under `plans/` and `demo-v1.html` were not edited.

## Workflow used

1. Owner: asked for a project review (understand plans and audits first, then check each section for logical correctness).
2. Agent: read `plans/00`, `plans/01`, `ai-audit/01`–`07`, `docs/`, and the code layout; ran backend, frontend and worker checks; reviewed five sections in parallel (infrastructure, collection, AI/models/statistics, backend API, frontend) with read-only subagents; verified the most severe claims directly in code, tests and the running stack.
3. Owner: asked to fix all critical issues.
4. Agent: implemented the critical fixes, rebuilt and reseeded the Compose stack, re-ran tests and smoke, and verified fixes against the live API.
5. Owner: review, browser check of the UI fixes, commit and push.

## Owner prompts (this revision)

| # | Prompt (summary / verbatim where short) | Outcome |
|---|-------------------------------------------|---------|
| 1 | Review the project; get familiar with plans and AI audits first; then check each section (infra, frontend, API, data collection) for logical correctness | Plan/audit reading, five-section review, consolidated report by severity |
| 2 | "I need you to fix all critical issues" | Critical and demo-blocking fixes implemented; stack rebuilt; smoke passed |
| 3 | "make a Ai audit file and give me commit message" | This file and a suggested commit message |

## Review findings (summary)

Full findings are in the review report of this session. Headline items:

| Severity | Area | Finding |
|----------|------|---------|
| High (demo) | Frontend | Every slider move blanked the workspace (`placeholderData` removed in rev 3) |
| High (demo) | Frontend | Preset from another sector inside a workspace mixed two sectors' numbers |
| High (demo) | Backend | Simulation slider bounds removed in rev 3 (out-of-range input returned NaN as `null`) |
| High (demo) | Product | No "synthetic data" disclaimer anywhere in the UI |
| High | Infra | `COLLECTION_ENABLED` and Firecrawl settings never reached the worker container |
| High | Worker | Second quarantine insert always failed (unique index on null `id`) |
| High | Worker | HTML adapter could not store missing cells (unregistered reason codes; markers parsed as numbers) |
| High | AI | Workflow A evidence check was a substring test; value, period, unit and entity were not verified |
| High (latent) | AI | Workflow C could overwrite curated DEMO simulation rows with Gemini output |
| Medium | Various | Budget reserve not atomic for monthly cap; rollback race; statistics ignore dimensions; `null` coerced to `0` in some API inputs; scenario fallback reports `SUPPORTED`; Mongo client leak; scheduler ignores per-source cron; HTTP 429/5xx not retried; table-selection bug in HTML parser |

Medium and Low findings listed above are **not** fixed in this revision.

## Deliverables (rev 4)

### A. Demo-blocking frontend and backend fixes

- [`backend/src/lib/simulationSchemas.ts`](../backend/src/lib/simulationSchemas.ts): slider bounds restored (cuts 0–50, sync 0–100), mirroring the UI sliders. Regression tests added in `simulationSchemas.test.ts`.
- [`frontend/src/context/SimulationContext.tsx`](../frontend/src/context/SimulationContext.tsx): `placeholderData` that keeps the previous result only within the same sector; debounced params flushed on sector reset and preset apply.
- [`frontend/src/components/PresetGallery.tsx`](../frontend/src/components/PresetGallery.tsx): presets of another sector navigate to that sector's workspace instead of mixing into the current one.
- [`frontend/src/components/AppShell.tsx`](../frontend/src/components/AppShell.tsx): persistent banner "Демонстрационни синтетични данни — не са официална статистика".

### B. Infrastructure

- [`compose.yaml`](../compose.yaml): worker now receives `COLLECTION_ENABLED`, `FIRECRAWL_BASE_URL` and `FIRECRAWL_MAX_REQUESTS_PER_DAY`.

### C. Worker: data collection

- [`worker/src/econet_worker/db/repos/observations.py`](../worker/src/econet_worker/db/repos/observations.py): quarantine rows always get a unique `id`; the same fix covers the simulation quarantine path.
- [`worker/src/econet_worker/collectors/html_table.py`](../worker/src/econet_worker/collectors/html_table.py): missing markers map to the registered `NOT_REPORTED` reason; numbers go through the shared locale-aware parser; original cell text is kept; unparseable cells are left for the pipeline to quarantine. Adds `html_parse.number_locale` (default `en`).
- [`worker/src/econet_worker/normalization/pipeline.py`](../worker/src/econet_worker/normalization/pipeline.py): skips re-parsing when a `missing_reason` is already set.

### D. Worker: AI, models and statistics

- [`worker/src/econet_worker/gemini/evidence.py`](../worker/src/econet_worker/gemini/evidence.py): `verify_extraction` requires the value to appear as a standalone number in a verbatim excerpt, the reference period to be stated in the excerpt or to label the same row, the unit to appear in the source, and indicator, activity and geo to match the source mapping. Returns a reason code on failure.
- [`worker/src/econet_worker/gemini/workflow_a.py`](../worker/src/econet_worker/gemini/workflow_a.py): uses `verify_extraction`; failure reasons are recorded as `ai_evidence:<reason>` flags and quarantined.
- [`worker/src/econet_worker/normalization/simulation_ingest.py`](../worker/src/econet_worker/normalization/simulation_ingest.py): candidates with a `simulation-gemini` source are never published to the registry; they are quarantined for owner review.
- [`worker/src/econet_worker/gemini/workflow_c.py`](../worker/src/econet_worker/gemini/workflow_c.py): each proposal is handled in its own try block, so malformed output is counted as quarantined instead of aborting the run after the budget was reserved.
- [`worker/src/econet_worker/validation/simulation_schemas.py`](../worker/src/econet_worker/validation/simulation_schemas.py): default `source_id` for manual CLI candidates changed from `simulation-gemini` to `owner_cli`.
- [`worker/src/econet_worker/statistics/align.py`](../worker/src/econet_worker/statistics/align.py): rejects infinite values, not only NaN.
- Lint-only cleanups: `gemini/config.py`, `gemini/validate_b.py`, `models/eval.py`, `statistics/series_ref.py`, `collectors/gemini_extract.py` and tests.

### E. Tests and CI hygiene

- `worker/tests/test_collect_html.py`: missing-cell expectations updated to `NOT_REPORTED`; locale and missing-cell regression tests added.
- `worker/tests/test_gemini_extraction.py`: table-driven tests for each verification rule.
- `worker/tests/test_ingest_candidate.py`: repeated quarantine does not collide.
- `worker/tests/test_simulation_ingest.py`: Gemini candidates cannot overwrite curated rows; repeated quarantine works.
- `worker/tests/test_seed_relationships.py`: counts derived from the config (the old test expected 3 relationships; the config has 20).
- Ruff errors (15) fixed; `ruff check src tests` passes.

## Verification performed (agent)

- Worker: `ruff check src tests` clean. `pytest` against `econet_stat_test` with current source mounted into an ephemeral container: **84 passed, 2 skipped** (skips need a real Gemini key or backend URI). Before the fixes: 69 passed, 2 failed, 48 skipped on the host.
- Backend: `npm run lint`, `typecheck` and `vitest`: **50 passed, 1 skipped**.
- Frontend: `npm run lint`, `typecheck` and `vitest`: **11 passed**.
- Compose: `docker compose up --build -d`; all services healthy; `mongodb-init` exited cleanly.
- Seeds: `./scripts/seed-all.sh` completed (demo 313 unchanged; relationships 20; simulation 8/24/16/8; models).
- Smoke: `./scripts/smoke-local.sh` exit 0.
- Live probes:
  - `schema_migrations` count 9; `relationships` indexes now `relationships_scope_id_unique`.
  - `COLLECTION_ENABLED=true` present in worker environment.
  - `sync=50` → 200; `sync=250` and `sync=-20` → 400; `energyCut=80` on hourly → 400.
  - `/topology?sector_id=nope` → 404.
  - Banner text present in served `AppShell.tsx`.

## Not verified

- **UI behaviour in a browser.** Playwright browsers are not installed in this environment. The slider-blanking fix and the cross-sector preset fix were verified by code reading and type/lint checks only. The owner should confirm both in the browser before the demo.
- **Live Gemini calls.** Not made (no key). Workflow A and C changes are covered by mock tests only.
- **Live Eurostat collection.** Not re-run in this revision; the LIVE observation was already present from earlier collection.

## AI-generated vs human-owned

| Area | AI-assisted | Owner |
|------|-------------|--------|
| Review report and severity triage | Primary author (Claude Code, read-only subagents for section reviews) | Verify and prioritise |
| Critical fixes (sections A–E above) | Primary author | Review, browser check, tests, commit |
| Commit history | Suggested message only | Commit and push |
| Presentation disclaimer wording | AI-drafted Bulgarian text | Confirm wording before the demo |

## Known limitations (rev 4)

- Medium and Low findings listed in the review remain open (scheduler per-source cron, HTTP 429/5xx retry, monthly budget atomicity, model rollback race, dimension-blind statistics, scenario fallback reporting `SUPPORTED`, Mongo client caching, `null`→`0` coercion in some POST bodies, HTML table selection, backend role broader than published collections, tracked build artifacts).
- Still localhost-only DEMO UI; no API auth or TLS (unchanged from rev 3).
- `frontend/src/demo/engine.js` and `_raw_demo_script.js` remain in the tree, unused at runtime.
- Workflow A's stricter evidence check may quarantine correct extractions where the period appears only in a column header. This is intentional (fail closed) but should be watched on the first live Gemini run.

## Relation to earlier audits

- [`05-implementation-rev-1.md`](05-implementation-rev-1.md) — Phases 01–18 hackathon build
- [`06-implementation-rev-2.md`](06-implementation-rev-2.md) — DEMO seed, demo-v1 React parity, simulation registry
- [`07-implementation-rev-3.md`](07-implementation-rev-3.md) — audit-driven hardening; several of its claims were found not to be live (stale containers, missing env pass-through, removed slider bounds), which this revision corrects
- **This log (rev 4)** — full-project logical review and fixes for critical findings

## Session audit request

**Prompt:**
> make a Ai audit fila and give me commit message

**AI response summary:** Wrote this audit, added it to the index in `AI-USAGE.md`, and supplied a suggested commit message (owner commits).

**Files affected:** `ai-audit/08-implementation-rev-4.md`, `AI-USAGE.md`, plus the code trees listed under Deliverables.

**Human review / tests:** Automated checks listed above passed. Browser verification of UI fixes and a live Gemini run are pending owner review.
