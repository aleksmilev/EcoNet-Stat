# EcoNet Stat

Informational economic intelligence platform for **intersectoral dependencies in Bulgaria**.

The product explores how energy, cost and emissions move within a sector and across linked sectors when demand changes — including cases where lower energy use still raises costs or emissions, or shifts burdens onto neighbours. It is a hackathon demonstration on local Docker Compose, not a production launch or a policy decision engine..

| | |
|---|---|
| **Geography** | Bulgaria (extensible schema; BG only for this demo) |
| **UI language** | Bulgarian |
| **Dataset scope** | Single scope `LIVE` (`DEMO` retired; migration `010`) |
| **Deadline** | Sunday, 29 November 2026, 13:00 Europe/Sofia |
| **Hosting** | Localhost only — production intentionally blank |

**Authoritative references**

| Document | Role |
|---|---|
| [`plans/00-master-project-plan.md`](plans/00-master-project-plan.md) | Product requirements, architecture, methodology, roadmap |
| [`plans/01-master-project-plan.md`](plans/01-master-project-plan.md) | Hackathon overrides (follow when they conflict with `00`) |
| [`demo-v1.html`](demo-v1.html) | Immutable UX/visual reference — never modify, move, or deploy as production UI |
| [`docs/development-workflow.md`](docs/development-workflow.md) | Phase loop, local-dev rules, owner-only Git |
| [`docs/local-ops-runbook.md`](docs/local-ops-runbook.md) | Cold start, seeds, backup/restore, presentation walkthrough |

---

## What the product does

EcoNet Stat periodically (or via CLI) collects public statistical information, normalizes and validates it, preserves provenance, and publishes a structured Bulgarian UI.

**Two primary data categories**

- **Type A — numerical observations:** energy, expenditure, emissions, activity and related indicators, indexed by entity, geography, period, source and dimensions.
- **Type B — relationships:** directional connections between sectors/indicators, structural flow evidence, and versioned mathematical models when justified.

Derived indicators, graph weights and scenario results are **calculated from published records**, not invented by scraping or by the LLM.

**Primary experience:** *Топология на междусекторните потоци и зависимости* — pick a sector, inspect indicators and topology links, review evidence, then evaluate hypothetical one-hop scenario changes (energy / cost / emissions reductions as separate inputs).

**Presentation walkthrough (after seeds):** open `http://127.0.0.1:5173/` → **Промишлено производство** → apply a scenario (e.g. −10%) → read expenditure/consumption deltas and neighbour highlights.

### What it is not

- Not an optimizer or automatic policy recommender
- Not a live sensor network, chatbot, or autonomous causal-discovery system
- Not a generator of fabricated LIVE statistics
- Not a claim that national aggregates describe individual facilities
- Not a public production deployment (Phase 18 public hosting is **DEFERRED**)

---

## Core principles

1. **Traceability** — published observations and models link to source, period, revision and processing version.
2. **Scientific integrity** — keep reported observations, derived values, estimates, associations, structural flows and hypothetical scenarios distinct.
3. **AI is an assistant, not truth** — optional Gemini extracts or proposes candidates; validated sources and deterministic engines decide what is published.
4. **Reproducibility** — same inputs, model versions and engine → equivalent results within documented tolerances.
5. **Separation** — the browser calls only the API. User requests never invoke Gemini or scrapers. The worker owns collection and AI jobs.
6. **Missing ≠ zero** — unavailable, confidential, N/A or invalid values are never coerced to `0`.
7. **Evidence and uncertainty** — show units, dates, scope, assumptions and limitations. Correlation or IO share ≠ proven intervention effect.
8. **Honest delivery** — prefer a complete vertical slice over unfinished breadth; status values `COMPLETED` / `PARTIAL` / `BLOCKED` / `DEFERRED`.

---

## Presentation sectors

Eight UI presentation groups (IDs are registry keys; NACE mappings are indicative and verified per dataset):

| ID | Sector (BG / EN) |
|---|---|
| S01 | Земеделие и напояване — Agriculture and irrigation |
| S02 | Хладилна логистика и складове — Cold-chain logistics and warehousing |
| S03 | Обществени сгради и институции — Public buildings and institutions |
| S04 | Строителство и строителни материали — Construction and materials |
| S05 | Хотели, болници и индустриални перални — Hotels, hospitals and industrial laundry |
| S06 | Търговия на дребно и супермаркети — Retail and supermarkets |
| S07 | Градски електротранспорт и куриерски услуги — Urban electric transport and couriers |
| S08 | Промишлено производство — Industrial manufacturing |

Supporting energy / water / waste entities exist in the long-term design; the hackathon demo centres on these eight.

### Sector links (44 edges)

Links between sectors (4–8 per sector, **44 total**) are derived from Eurostat evidence for Bulgaria — not hand-authored for visual balance:

| Dataset | Role | Period used |
|---|---|---|
| `naio_10_cp16` | Monetary use-table linkages | 2020–2022 |
| `env_ac_pefasu` | Physical energy flow dependence | 2023 |
| `env_ac_ainah_r2` | CO₂ intensity tilt | 2024 |

Generator: [`scripts/derive_sector_links.py`](scripts/derive_sector_links.py). Method, thresholds, exclusions and per-link evidence: [`research_notes/sector-links/README.md`](research_notes/sector-links/README.md).

Refresh (optional):

```bash
python3 scripts/derive_sector_links.py --fetch   # omit --fetch to reuse research_notes/sector-links/raw/
./scripts/seed-all.sh
```

---

## Architecture

![EcoNet Stat system architecture — frontend, Next.js API, worker collection/validation, jobs, and MongoDB](diagram.png)

```text
Browser ──► React/Vite frontend (:5173, 127.0.0.1 only)
                │  same-origin proxy /api/v1/*
                ▼
           Next.js Node API (internal; no host port)
                │  read-only queries + deterministic scenario/model eval
                ▼
           MongoDB 9.0.8 replica set rs0 (internal; volume mongodb_data)
                ▲
           Python worker (uv) — scheduler, collectors, validation,
                                optional Gemini / Firecrawl, seeds, jobs
```

| Service | Responsibility |
|---|---|
| **frontend** | Bulgarian UI, topology (D3), sector workspace, scenario explorer; proxies `/api/v1` |
| **backend** | Read API, Zod validation, observation/topology/relationship/simulation/scenario endpoints; never calls Gemini or scrapers on request |
| **worker** | Collection, normalize/validate/publish-or-quarantine, jobs/leases, optional AI workflows, CLI ops |
| **mongodb** | Sole application datastore (observations, registries, jobs, models, audit metadata) |

Optional Firecrawl is a separate Compose profile / later infra concern — **not** required for the core demo. Core must run with Gemini and Firecrawl **DISABLED** (zero budget caps / flags off).

---

## Technology stack

| Layer | Choice (pinned in lockfiles / images) |
|---|---|
| Frontend | React 19, Vite 6, TypeScript, Tailwind 3, D3, TanStack Query, Recharts, Playwright |
| Backend | Next.js 15 (App Router, Node runtime), Zod, MongoDB Node driver |
| Worker | Python ≥3.12, uv, httpx, Pydantic, APScheduler, google-genai (optional) |
| Database | MongoDB 9.0.8 single-node replica set `rs0`, least-privilege app users |
| Orchestration | Docker Compose (`compose.yaml`); npm + uv; no floating `latest` tags |

Package managers: independent `npm` apps for frontend/backend; `uv` for the worker. Prefer `npm ci` and `uv sync --locked`.

---

## Repository layout

```text
econet-stat/
  demo-v1.html                 # immutable visual reference (not served by Compose)
  diagram.png                  # system architecture diagram (embedded in README)
  README.md
  AI-USAGE.md                  # AI disclosure index
  ai-audit/                    # chronological AI session logs
  compose.yaml
  .env.example
  frontend/                    # React + Vite
  backend/                     # Next.js API under src/app/api/v1/
  worker/                      # Python package econet_worker
  contracts/                   # JSON Schema, fixtures, OpenAPI
  config/                      # sectors, indicators, sources, relationships, simulation
  infrastructure/mongodb/      # image, replica-set + user init
  scripts/                     # seed-all, smoke-local, derive_sector_links, …
  plans/                       # master plans + per-phase plans
  docs/                        # workflow, runbook, ADRs, source catalog
  research_notes/sector-links/ # Eurostat derivation evidence
  reports/                     # research notes for baselines etc.
```

Frontend application code lives under `/frontend`. Do not treat `demo-v1.html` as the running product.

---

## Phase status

Implementation followed numbered phase plans under [`plans/`](plans/). Phase plan filenames look like `01-project-foundation.md` — **not** the same file as `01-master-project-plan.md`.

| Phase | Plan | Status |
|---:|---|---|
| 01 | [`01-project-foundation.md`](plans/01-project-foundation.md) | COMPLETED |
| 02 | [`02-sector-indicator-registry.md`](plans/02-sector-indicator-registry.md) | COMPLETED |
| 03 | [`03-database-architecture.md`](plans/03-database-architecture.md) | COMPLETED |
| 04 | [`04-normalization-validation.md`](plans/04-normalization-validation.md) | COMPLETED |
| 05 | [`05-structured-data-collection.md`](plans/05-structured-data-collection.md) | COMPLETED |
| 06 | [`06-scheduler-job-management.md`](plans/06-scheduler-job-management.md) | COMPLETED |
| 07 | [`07-backend-data-api.md`](plans/07-backend-data-api.md) | COMPLETED |
| 08 | [`08-frontend-dashboard.md`](plans/08-frontend-dashboard.md) | COMPLETED |
| 09 | [`09-unstructured-web-collection.md`](plans/09-unstructured-web-collection.md) | COMPLETED |
| 10 | [`10-gemini-information-extraction.md`](plans/10-gemini-information-extraction.md) | COMPLETED (live Gemini optional; mocks gate CI) |
| 11 | [`11-structural-economic-relationships.md`](plans/11-structural-economic-relationships.md) | COMPLETED — FIGARO deferred post-hackathon |
| 12 | [`12-interactive-economic-topology.md`](plans/12-interactive-economic-topology.md) | COMPLETED |
| 13 | [`13-statistical-analysis-engine.md`](plans/13-statistical-analysis-engine.md) | COMPLETED |
| 14 | [`14-gemini-relationship-intelligence.md`](plans/14-gemini-relationship-intelligence.md) | COMPLETED |
| 15 | [`15-mathematical-model-engine.md`](plans/15-mathematical-model-engine.md) | COMPLETED |
| 16 | [`16-scenario-calculation-api.md`](plans/16-scenario-calculation-api.md) | COMPLETED |
| 17 | [`17-interactive-scenario-explorer.md`](plans/17-interactive-scenario-explorer.md) | COMPLETED |
| 18 | [`18-production-deployment.md`](plans/18-production-deployment.md) | COMPLETED (localhost) — **PARTIAL** overall; public production **DEFERRED** |
| 19 | [`19-ux-ui-professional-craft.md`](plans/19-ux-ui-professional-craft.md) | COMPLETED |

Notable post-phase product decisions: **DEMO dataset scope retired**; sector neighbour registry replaced with **Eurostat-derived 44-link graph**.

---

## Methodology (short)

- **Observations** pass normalize → validate → publish or quarantine (`ingest_candidate`). Invalid candidates are not silently shown as success.
- **History for presentation** may include labelled synthetic / baseline series for the eight sectors; LIVE collection prefers the latest available official reference period (no full historical backfill required for the demo).
- **Relationships / links** displayed for simulation come from Eurostat-backed derivation (see sector links above). Effect sizes are not invented by Gemini.
- **Scenarios** are one-hop, deterministic evaluations against approved/versioned model or simulation registry config. Outcomes may be reduction-supported, transfer-detected, mixed, inconclusive, or insufficient evidence — never forced “success.”
- **Retention:** do not persist full scraped bodies; keep minimal provenance and permitted evidence excerpts/locators.
- **ADRs:** [`docs/decisions/0001-mongodb-replica-set.md`](docs/decisions/0001-mongodb-replica-set.md), [`docs/decisions/0002-observation-identity-and-numeric.md`](docs/decisions/0002-observation-identity-and-numeric.md).

Deeper product methodology lives in [`plans/00-master-project-plan.md`](plans/00-master-project-plan.md). Source coverage notes: [`docs/source-catalog/coverage.md`](docs/source-catalog/coverage.md).

---

## Local development

**Published host port:** frontend only at `127.0.0.1:5173`. Backend, worker and MongoDB stay on the internal Compose network. API path: `http://127.0.0.1:5173/api/v1/...`.

### Cold start

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
curl -fsS http://127.0.0.1:5173/api/v1/health/ready
curl -fsS 'http://127.0.0.1:5173/api/v1/simulation/sectors'
docker compose exec worker uv run python -m econet_worker health
```

`mongodb-init` runs once to initiate `rs0` and create application users. If init failed after Mongo became healthy:

```bash
docker compose up mongodb-init
```

All APIs serve a single dataset scope, `LIVE` (default). The former `DEMO` scope is rejected.

### Database init and seeds (Phase 03+)

Baseline series, sector links and the simulation registry are applied through the ingest/seed pipeline — not a raw `mongorestore` for demo content.

```bash
docker compose up -d mongodb mongodb-init backend worker
docker compose exec worker uv run python -m econet_worker init-db
./scripts/seed-all.sh
```

Manual equivalents:

```bash
docker compose exec worker uv run python -m econet_worker seed-registries
docker compose exec worker uv run python -m econet_worker seed-baseline
docker compose exec worker uv run python -m econet_worker seed-relationships
docker compose exec worker uv run python -m econet_worker seed-models
docker compose exec worker uv run python -m econet_worker seed-simulation
docker compose exec worker uv run python -m econet_worker sources
```

Optional LIVE collect (requires network; `COLLECTION_ENABLED=true`):

```bash
docker compose exec worker uv run python -m econet_worker collect --source eurostat-nrg_pc_205
```

Upgrading an existing DB: `init-db` applies migrations including `010_retire_demo_scope` (deletes retired DEMO documents); then re-run the seed chain.

### Worker ops

The worker container runs `econet_worker run` (scheduler + job loop). Manual controls:

```bash
docker compose exec worker uv run python -m econet_worker jobs list
docker compose exec worker uv run python -m econet_worker scheduler pause
docker compose exec worker uv run python -m econet_worker scheduler resume
```

Set `COLLECTION_ENABLED=false` to stop the scheduler from enqueueing collects (CLI collect still works).

### Registry validation (Phase 02+)

```bash
cd worker && uv sync --locked --extra dev
uv run python -m econet_worker registry validate
```

### Package checks (host)

```bash
cd backend && npm ci && npm run lint && npm run typecheck && npm run test
cd ../frontend && npm ci && npm run lint && npm run typecheck && npm run test
cd ../worker && uv sync --locked --extra dev && uv run ruff check src tests && uv run pytest
```

### Localhost smoke (Phase 18)

```bash
./scripts/smoke-local.sh
```

Details: [`docs/local-ops-runbook.md`](docs/local-ops-runbook.md).

### Frontend E2E (stack up + seeds; not run in CI)

```bash
cd frontend && npx playwright install chromium && npm run test:e2e
```

---

## Environment and secrets

Copy [`.env.example`](.env.example) → `.env`. Defaults are **weak** and intended for loopback-only development.

| Variable group | Notes |
|---|---|
| `MONGO_*` / `MONGODB_*` | Root and app users; Compose fills in-network URIs |
| `GEMINI_*` | Zero caps / `GEMINI_ENABLED=false` ⇒ **DISABLED** |
| `FIRECRAWL_*` | Same pattern — off until intentionally enabled |
| `COLLECTION_ENABLED` | Scheduler collect enqueue gate |
| `WORKER_CONCURRENCY` / `WORKER_POLL_SECONDS` | Job loop tuning |

Never commit real keys. Never expose secrets through Vite public env. Change all `change-me-*` passwords before any LAN or internet exposure.

---

## HTTP API (overview)

All routes under `/api/v1` (via the frontend proxy). Selected groups:

| Area | Examples |
|---|---|
| Health | `GET /health`, `GET /health/ready` |
| Sectors / observations | `GET /sectors`, `GET /sectors/{id}`, `GET /observations`, coverage & freshness |
| Topology / relationships | `GET /topology`, `GET /relationships`, evidence by id |
| Analysis / models | `GET/POST` analysis runs, `GET /models/{id}`, model evaluate |
| Simulation | `GET /simulation/sectors`, presets, hourly, evaluate, evaluate-annual |
| Scenarios | `GET /scenarios/templates`, `POST /scenarios/evaluate` |

Contracts and fixtures live under [`contracts/`](contracts/). The backend remains read-oriented for browser traffic; write paths for collection and publication belong to the worker.

---

## Known limitations

- Frontend Compose service runs **Vite dev**, not a hardened static production build.
- No TLS, public reverse proxy, or edge rate limiting.
- Gemini / Firecrawl off by default; live spend is owner-gated.
- FIGARO-based structural IO import deferred post-hackathon (Phase 11).
- Public cloud/production hosting deliberately unspecified (Phase 18).
- National statistics lag and scope limits must remain visible in the UI; facility-level truth is out of scope.
- Informal laptop guidance: ~2–4 GB RAM for the full stack; reduce `WORKER_CONCURRENCY` if constrained.

Backup / restore procedures: [`docs/local-ops-runbook.md`](docs/local-ops-runbook.md).

---

## Firecrawl (optional)

Not required for Phase 01 or the core demo path. When enabled later, use a separate Compose profile, pin the upstream release after smoke test, and keep its unauthenticated surface off the public internet. Do not confuse Firecrawl’s internal Redis/Postgres with EcoNet’s application MongoDB.

---

## Collaboration and AI disclosure

- **Owner** reviews, tests, commits and pushes. **Cursor never** commits, pushes, merges, or rewrites Git history; it may suggest a why-focused commit message when asked.
- Phase workflow: plan → approve → implement → verify → record status honestly. See [`docs/development-workflow.md`](docs/development-workflow.md).
- AI assistance is disclosed in [`AI-USAGE.md`](AI-USAGE.md) with detailed logs under [`ai-audit/`](ai-audit/). Keep secrets out of audit logs.

---

## Quick doc index

| Path | Contents |
|---|---|
| [`plans/00-master-project-plan.md`](plans/00-master-project-plan.md) | Full product specification |
| [`plans/01-master-project-plan.md`](plans/01-master-project-plan.md) | Hackathon implementation decisions |
| [`plans/NN-*.md`](plans/) | Per-phase approved scope and verification |
| [`docs/development-workflow.md`](docs/development-workflow.md) | How owner + agent collaborate |
| [`docs/local-ops-runbook.md`](docs/local-ops-runbook.md) | Day-of-demo operations |
| [`docs/source-catalog/coverage.md`](docs/source-catalog/coverage.md) | Source coverage notes |
| [`docs/decisions/`](docs/decisions/) | Architecture decision records |
| [`research_notes/sector-links/`](research_notes/sector-links/) | Link derivation evidence |
| [`scripts/smoke-local.sh`](scripts/smoke-local.sh) | Automated localhost smoke |
| [`demo-v1.html`](demo-v1.html) | UX reference only |
