# EcoNet Stat — Implementation Master Plan

**Version:** 1.0 — owner decisions incorporated  
**Status:** Ready for sequential implementation; no feature is assumed implemented  
**Deadline:** Sunday, 29 November 2026, 13:00 Europe/Sofia (EET)  
**Team:** One developer, assisted by Cursor AI  
**Scope:** Hackathon demonstration, not a production launch  
**Canonical path:** `/plans/01-master-project-plan.md`  
**Product requirements:** `/plans/00-master-project-plan.md`  
**Mandatory frontend reference:** `/demo-v1.html`  
**AI disclosure:** `/AI-USAGE.md` (index) and `/ai-audit/`  
**Collaboration workflow:** `/docs/development-workflow.md`

## 1. How to use this plan

Read both master plans before planning any code. The first describes the product and long-term architecture; this companion specifies the implementation for the hackathon and incorporates the owner's answers to the 45-question questionnaire. Where this plan explicitly narrows or overrides the first, follow this plan. The existing 18 phase names and numbers remain unchanged. `01-master-project-plan.md` is not the individual Phase 01 plan.

For each phase, inspect the actual repository, create its named plan using the template in Section 30 of the first master plan, implement only the approved scope, run the specified checks, and record results and limitations. The owner reviews and tests all AI changes and performs Git commits and pushes personally. Cursor must never commit, push, merge, or rewrite Git history; it may suggest a commit message when asked. Do not mark a phase complete without verified acceptance criteria. Use `COMPLETED`, `PARTIAL`, `BLOCKED`, or `DEFERRED` with a reason when time or data prevents full delivery. Never hide a missing integration behind a mocked success.

The deadline is a hard constraint. All 18 phases describe the desired system, but completion of all 18 is not a credible guarantee for one developer in the remaining time. The release gate is a working local presentation with a real current-data ingestion path, clearly isolated illustrative historical data, and a trustworthy interactive topology. Prefer a complete small vertical slice over unfinished broad functionality. If a stage is deferred, dependent features may use an explicit, deterministic DEMO-only fixture or remain disabled; they must not claim to satisfy the deferred real-data stage. Do not implement unrelated future features.

### Authority and overrides

| Topic | Decision for the hackathon |
|---|---|
| Team / scope | Solo developer; hackathon only; deadline above |
| Deployment | Linux, local Docker Compose, one host, isolated services; production details intentionally blank |
| Stack | React/Vite/TypeScript/Tailwind/D3, Next.js Node API, Python worker, MongoDB |
| Package managers | Independent npm apps; Python uv; commit lockfiles |
| Source scope | Bulgaria only for now; extensible geography schema; eight original presentation sectors, extensible registry |
| History | No real historical backfill initially; fetch the latest available official reference period; separate clearly labelled synthetic history for presentation |
| Collection | Manually configured subscriptions and CLI; no automatic source discovery; self-hosted Firecrawl for relevant unstructured pages |
| Retention | Do not retain full scraped documents or original response bodies; retain minimal provenance and permitted evidence excerpts/locators |
| Formats | JSON and selected HTML first; no general PDF, OCR, Excel, CSV or other format framework required for the demo. Add a narrowly scoped parser only if necessary for a selected source. |
| AI | Gemini key supplied later, deterministic parsing first, material-change-triggered relationship workflow; configurable cost controls |
| Approval | Autonomous publication after validation; AI approval plus deterministic checks for new/changed models, no manual model approval gate or admin dashboard |
| Relationships | Only sufficiently supported relationships displayed in LIVE; allow both supported documented nonnumerical dependencies and supported quantitative ones; never invent an effect size |
| Modelling | Gemini suggests structures; coefficients only from verified evidence or deterministic analysis of appropriate real data; versioned incremental updates; one-hop scenario effects |
| UI | Preserve `/demo-v1.html`; Bulgarian; both original views; no cross-sector comparison page for now; debounce scenario requests |
| Maintenance | Code/configuration/migration changes by owner; autonomous jobs; no public/admin editing UI |

The owner answers are sufficient. Remaining low-level choices below are engineering defaults, not claims that dependencies have been installed or data availability measured. No extra questionnaire is needed. Secrets, spending caps, and production details intentionally remain configurable/unset. If a dependency fails a real compatibility check, document and narrow the scope rather than silently substituting a different stack.

## 2. Local service architecture

```mermaid
flowchart LR
  Browser -->|single origin| FE[React Vite frontend]
  FE -->|proxy /api/v1| API[Next.js Node API]
  API -->|read only| DB[(MongoDB econet_stat)]
  Worker[Python worker] -->|write and read| DB
  Worker -->|approved endpoints| Sources[Official BG data sources]
  Worker -->|optional scrape| FC[Self-hosted Firecrawl]
  Worker -->|optional AI A and B| Gemini[Gemini API]
```

The frontend proxy forwards requests; it does not execute Next.js in the browser. The backend must not invoke scraping or Gemini during user requests. MongoDB is the only EcoNet Stat application database. Firecrawl is an additional infrastructure dependency, not a replacement for the Python worker. The upstream self-hosted server uses supporting services (including Redis, PostgreSQL and browser infrastructure); do not confuse these internal dependencies with application data stores. Use a pinned upstream Compose deployment or supported lightweight self-hosted variant only after a smoke test. Keep its network/private endpoint separate. Do not expose its unauthenticated service to the public internet. Do not force its startup when the core demo uses structured APIs.

### 2.1 Repository and service layout

```text
econet-stat/
  demo-v1.html                     # immutable visual reference
  AI-USAGE.md
  plans/
    00-master-project-plan.md
    01-master-project-plan.md
    01-project-foundation.md       # created in individual planning step
    ...
  frontend/                        # React + Vite + TS
    src/{api,components,features,pages,visualizations}/
    package.json
    package-lock.json
    Dockerfile
  backend/                         # Next.js App Router, Node runtime
    src/app/api/v1/
    src/{db,repositories,services,schemas,calculations}/
    package.json
    package-lock.json
    Dockerfile
  worker/
    src/econet_worker/{collectors,normalization,validation,db,jobs,ai,statistics,models}/
    tests/
    pyproject.toml
    uv.lock
    Dockerfile
  contracts/{json-schema,fixtures,openapi}/
  config/{sectors,indicators,sources}/
  infrastructure/{mongodb,firecrawl}/
  docs/{decisions,source-catalog,methodology}/
  .cursor/rules/
  compose.yaml
  .env.example
  .gitignore
  README.md
```

Do not pre-create empty modules for all future phases. Use one Compose project for core services and a documented optional Firecrawl profile/project. No Kubernetes, Kafka, application Redis, application PostgreSQL, vector database, user accounts, admin UI or external hosting setup. Prefer supported stable runtime releases (Node LTS, Python stable supported by dependencies, MongoDB supported release); resolve actual versions and pin them in Phase 01, no floating `latest` tags. Use npm `ci` and `uv sync --locked` once locks exist. Keep dev and test database contents separated.

### 2.2 Compose interfaces and startup

| Service | Network / port | Responsibility |
|---|---|---|
| `frontend` | host `127.0.0.1:5173`, container 5173 | Vite dev server, proxy `/api/v1` to `http://backend:3000` |
| `backend` | private 3000 | Node API; connect with limited Mongo identity |
| `mongodb` | private 27017 | named persistent volume, authenticated service |
| `worker` | no inbound port | scheduler, CLI, collectors, AI and models |
| `firecrawl` group | optional private endpoint, e.g. 3002 | self-hosted collection provider; actual endpoint from pinned upstream release |

Use a private application network with no published MongoDB port. Permit outbound access only where needed; the worker also needs external source/Gemini access. For multi-document revision transactions use an authenticated single-node replica set, initialize it idempotently and wait for primary readiness. If using a simpler standalone MongoDB initially, use immutable revisions with atomic current-pointer updates and recovery tests rather than pretending transactions are available; record the choice. Prefer the replica-set option if it works within the demo time. Bind-mount application code only for development/hot reload. Preserve named DB volumes. Provide health checks, startup dependency readiness and bounded retries; avoid relying on Compose startup order alone.

Proposed operational commands (implement and document the actual equivalents in their owning phases):

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
docker compose logs -f worker
docker compose exec worker uv run python -m econet_worker init-db
docker compose exec worker uv run python -m econet_worker seed-demo
docker compose exec worker uv run python -m econet_worker collect --subscription <id>
docker compose exec worker uv run python -m econet_worker jobs list
curl -fsS http://127.0.0.1:5173/api/v1/health/ready
```

Do not claim these commands exist until implemented. `docker compose down` should preserve data; do not use `-v` on the owner's database without explicit approval. Use separate test database/volume and do not require external AI keys for CI/unit tests.

### 2.3 Configuration contract

Use `.env` ignored by Git, `.env.example` with placeholders, typed startup settings, and no Vite exposure of secrets. Example variables:

```dotenv
APP_ENV=development
MONGODB_DATABASE=econet_stat
MONGODB_BACKEND_URI=
MONGODB_WORKER_URI=
GEMINI_ENABLED=false
GEMINI_API_KEY=
GEMINI_EXTRACTION_MODEL=
GEMINI_RELATIONSHIP_MODEL=
GEMINI_MONTHLY_BUDGET_USD=0
GEMINI_MAX_REQUESTS_PER_DAY=0
GEMINI_MAX_INPUT_TOKENS=12000
GEMINI_MAX_OUTPUT_TOKENS=2048
FIRECRAWL_ENABLED=false
FIRECRAWL_BASE_URL=
FIRECRAWL_MONTHLY_BUDGET_USD=0
FIRECRAWL_MAX_REQUESTS_PER_DAY=0
FIRECRAWL_MAX_CONCURRENT=1
COLLECTION_ENABLED=true
WORKER_CONCURRENCY=1
WORKER_POLL_SECONDS=15
DEMO_DATA_ENABLED=true
```

Zero spending/request caps mean external AI/scraping disabled until explicitly configured, not unlimited. A self-hosted scraper may be enabled with a positive request cap and zero paid-service spend only if configured as no paid external dependency; enforce resource/time limits separately. Initial values are conservative engineering defaults; adjust via configuration and test. Verify actual Gemini models, limits and prices against the account when the owner supplies credentials. Use provider pricing currency for metering (USD where applicable), not the UI currency. Store estimated per-request costs plus actual usage where provided. A local cap cannot guarantee provider invoice totals; provider-side quotas/budget controls should be used when available. Core demo must start even without Gemini/Firecrawl; log `DISABLED` rather than fabricate AI output.

### 2.4 Production configuration (intentionally blank)

| Setting | Value |
|---|---|
| Hosting/provider | |
| Domain | |
| Production machine specifications | |
| Deployment topology | |
| TLS/reverse proxy | |
| Production budget | |
| Backup destination / schedule | |

If later deployed, the browser uses one origin and `/api/v1` routes internally to Next.js. Do not allocate cloud resources or assume production hosting.

## 3. Data dictionary and evidence boundaries

Keep the eight presentation sectors from the first master plan, using stable IDs compatible with the prototype where practical:

| ID | Bulgarian UI label | Indicative official coverage (verify, not equivalence) |
|---|---|---|
| `agri` | Земеделие и напояване | Agriculture A/A01 |
| `logistics` | Хладилна логистика и складове | Warehousing H52; cold-chain subset often unavailable |
| `buildings` | Обществени сгради и институции | Relevant public administration/education activities; building-use boundary separate |
| `construction` | Строителство и строителни материали | F construction; manufacturing materials separate |
| `hospitality` | Хотели, болници и индустриални перални | I55, Q86, relevant laundry activities; not one official industry |
| `retail` | Търговия на дребно и супермаркети | G47; supermarket subset distinct |
| `transport` | Градски електротранспорт и куриерски услуги | H49/H53 where relevant; electric subset distinct |
| `manufacturing` | Промишлено производство | C manufacturing |

Supporting nodes may include energy supply, water, wastewater, waste/recycling and other properly identified entities. Use distinct IDs, not the prototype's sometimes inconsistent SEC codes. Do not infer official data granularity from presentation labels. Registry fields: `id`, `label_bg`, `label_en`, `category`, `description_bg`, `kind` (`presentation`/`supporting`/`official_activity`), mapping IDs, display order, enabled flag, classification system/version and scope. Separate `economic_activities` and `sector_mappings`; a group may overlap another. Never sum overlapping groups into a national total. Geography initially `BG`, validated ISO-style country identifier, not hardwired into every database query; UI accepts BG only for this release.

Minimum valuable indicators, collect only those with a verified purpose/source:

| ID | Unit / basis | Priority |
|---|---|---|
| `electricity_consumption` | MWh, final/use boundary documented | P0 |
| `energy_final` | MWh, explicitly final energy | P0 if available |
| `electricity_price` | EUR/MWh, consumer/market basis and band explicit | P0 |
| `energy_expenditure` | EUR, period and price basis explicit | P0; report or derive separately |
| `co2_direct` | t CO2 | P0 if available |
| `ghg_direct` | t CO2e, not interchangeable with CO2 | P0 if available |
| `operating_expenditure` | EUR, distinct from energy expenditure | P1 if available |
| `activity_volume` / `real_output` | registered physical unit or constant-price EUR | P1 if needed for scenarios |
| `grid_emission_factor` | kg CO2e/MWh, methodology and period | P1 if verified |
| `water_use`, `waste_generated`, `freight_activity` | m3, t, tonne-km respectively | Only if required for supported relationships |

Register each indicator's exact meaning, permitted units, frequency, dimensions, aggregation type (flow/stock/rate/index), source mapping, bounds, and conversions. Preserve distinctions between nominal and real prices, wholesale and retail prices, energy vs power, physical vs monetary flows, direct CO2 vs GHG CO2e, territorial vs residence accounting. No currency conversion without recorded rate, basis and period. Historical BGN official values retain original currency; display converted EUR only with defensible conversion rules. Do not treat national energy balances as sector final consumption without matching definitions.

Support hourly, daily, monthly, quarterly, half-yearly, annual and irregular intervals, with UTC timestamps and `[start,end_exclusive)`; local source time zone explicit for hourly data. Never turn annual observations into monthly/hourly samples by interpolation. The current state means the latest available reference period for a particular compatible series, not the day of retrieval. Each metric has its own reference period and freshness.

## 4. LIVE and DEMO isolation — mandatory

The owner explicitly authorizes dummy historical values **for presentation only**. These are not observations about Bulgaria. This is the largest practical change to the original plan.

- Use a mandatory `dataset_scope` enum (`LIVE`, `DEMO`) in observations, relationships, evidence, models, scenarios, analysis runs and published records; include it in all relevant identity hashes, indexes, foreign references and cache keys. Store internal ingestion jobs as LIVE only unless explicitly fixture tests. All public repository reads require scope; no implicit merging or fallback. Enforce via repository interfaces and tests. Separate physical collections may be used if needed to enforce visibility; the application still uses one MongoDB database.
- Default public view is LIVE. Explicit visible switch to DEMO with a persistent Bulgarian banner: `Демонстрационни синтетични данни — не са официална статистика`. Demo mode uses its own synthetic baseline/history, edges and models. In LIVE, no historical data produces a truthful empty state. Never overlay synthetic history on a live chart or use it to estimate LIVE coefficients. Do not call a synthetic fixture a real source or cite an official institution for it.
- Deterministic fixture generator with fixed seed/version, all eight sectors, a small set of compatible annual/monthly historical examples and one or two coherent scenario templates. Store fixture origin `synthetic_fixture`, version, seed, scope; no invented source URL. Repeat seed idempotently. Make it obvious in exports/API and inspector. Prefer 2019–2025 annual examples or other clearly documented illustrative periods, not a false current reading; this date range is an engineering choice only.
- DEMO calculations use the same restricted evaluator, but demo models are permanently ineligible for LIVE. Synthetic series can exercise statistical code only in tests or DEMO, never as empirical evidence. Do not reuse the prototype's unsupported simulation coefficients even in DEMO without labelling and isolating them; prefer simple coherent accounting/physical fixture examples with explicit assumptions.
- A source revision or model promotion cannot change scope. Reject mixed-scope inputs, missing scope, and requests that attempt to bypass scope. Tests must demonstrate that DEMO history, edges and coefficients cannot leak into LIVE.

## 5. MongoDB and contracts

Use JSON Schema/OpenAPI plus Pydantic and Zod runtime validation. Prefer shared golden JSON fixtures over full code generation on the deadline. Stable string IDs; date strings on the wire (ISO 8601), BSON dates internally; serialize ObjectId consistently if used. Enforce finite numbers; monetary precision policy documented (Decimal128 for original/accounting values where needed; explicit conversion and output rounding; do not round before comparisons). Use standard numeric IEEE-754 doubles in scenario evaluation with a documented tolerance; present rounded values only at UI boundary.

### 5.1 Collections and ownership

| Collection | Minimal purpose / key |
|---|---|
| `sectors`, `economic_activities`, `sector_mappings`, `indicators` | Stable registry IDs; version/mapping metadata |
| `sources`, `source_subscriptions` | Approved provider and exact dataset/URL, parser, schedule, scope |
| `source_documents` | Metadata only: locator, retrieval date, fingerprint, licence, bounded evidence excerpt if permitted; no full response body/GridFS |
| `observations` | Validated revision records; scope + identity + revision |
| `observation_quarantine` | Invalid/ambiguous candidates and reason, not public |
| `relationships`, `relationship_evidence`, `relationship_measurements` | Indicator endpoints, supporting facts, computed measurements and applicability |
| `relationship_models` | Immutable model versions, review result and input/evidence references |
| `model_proposals` | Internal Gemini candidates, failures, decisions; not public |
| `collection_jobs`, `analysis_runs`, `ai_runs` | Durable processing status, statistics, metadata/usage |
| `audit_events`, `schema_migrations` | State changes, versioned database init |

Implement collections as required by each phase, not all at once. MongoDB backend account reads only published collections/explicit published read views, not internal quarantine/proposals/jobs/AI raw logs. Worker writes required internal/published records; owner migration identity can manage schema and roles. Enforce published status at database boundary where practical (read views or separate published collections, with narrow custom role); repository filters remain mandatory. Backend never writes. For demo state changes use worker CLI/configuration/migrations; no admin HTTP endpoints. Database modifications are reviewed code/scripts, not untracked direct edits to production-style data.

### 5.2 Observation and provenance contract

Example is an illustrative contract only; `example` is not a real source and cannot be published LIVE.

```json
{
  "dataset_scope": "LIVE",
  "identity_hash": "<computed-sha256>",
  "revision": 1,
  "is_current": true,
  "activity_id": "nace_rev2_C",
  "indicator_id": "electricity_consumption",
  "geo": "BG",
  "period": {"start": "2024-01-01", "end_exclusive": "2025-01-01", "frequency": "annual"},
  "dimensions": {"energy_boundary": "final"},
  "value": 1250.0,
  "unit": "MWh",
  "original": {"value_text": "1.25", "unit": "GWh"},
  "value_type": "reported",
  "missing_reason": null,
  "publication_status": "published",
  "quality_flags": [],
  "source_id": "example",
  "dataset_id": "example",
  "source_document_id": "example-retrieval-id",
  "source_locator": {"url": "<approved URL>", "cell": "<dimension coordinate>"},
  "published_at": null,
  "retrieved_at": "2026-11-28T10:00:00Z",
  "normalization_version": "1"
}
```

Identity is SHA-256 of canonical serialization of scope, source, dataset, activity, geography, indicator, frequency, period boundaries, sorted normalized dimensions. Use unique `(dataset_scope, identity_hash, revision)` and partial unique `(dataset_scope, identity_hash)` for `is_current:true` if using atomic transaction. Alternative current-pointer approach requires equivalent uniqueness. Index `(scope, geo, activity_id, indicator_id, period.start)` for charts/state, `(scope, source_id, dataset_id)` for source lookups, relation endpoint indexes, `(status,run_after,priority)` and lease indexes for jobs. Keep document sizes bounded; no unlimited histories inside a document. Never use display labels as identifiers.

For an identical normalized observation and substantive source flags, do not create a revision; update collection freshness metadata. If value, meaning, unit basis, or substantive quality changes, preserve old revision, publish new revision atomically and trigger affected model reevaluation. Distinct sources remain distinct; choose explicit source priority only when compatible. Conflicts are flagged rather than averaged. Null with missing reason (`NOT_REPORTED`, `NOT_APPLICABLE`, `CONFIDENTIAL`, `INVALID`, `NOT_YET_PUBLISHED`, `UNAVAILABLE`) is never zero. Source flag changes, including provisional/revised status, must be preserved.

### 5.3 No full source copies

Fetch and parse raw payloads in memory or temporary files with guaranteed cleanup. Persist URL, dataset/version, source release/reference dates, retrieved timestamp, HTTP validators, SHA-256 content hash, normalized relevant-data fingerprint, parser/prompt version, dimensions/table/cell locator, original numeric text/unit, a short exact excerpt only when reuse permits, and verification result. Never persist entire page, PDF, raw JSON response, Firecrawl result, or full source text in MongoDB/logs/AI run records. Configure the scraper's own retention as narrowly as the pinned release supports and document unavoidable internal temporary storage. This deliberately overrides the original raw snapshot and replay requirement. Numeric calculations can be reproduced from retained revisions and models; exact historical source extraction cannot always be rerun if upstream content changes. Replay means refetch current content, not recover old deleted bytes. If source policy disallows retaining the evidence needed to validate a claim, abstain or keep it out of LIVE. Test fixtures may be authored synthetic examples stored in repo, not copied full live documents.

## 6. Collection and normalization implementation

### 6.1 Source onboarding and current-only policy

Start with one or two official structured datasets that actually return usable BG data, preferably Eurostat energy use/price or national accounts. Verify dataset codes, exact dimensions, units, latest period, licence, API response shape and coverage before enabling. Candidate sources from master plan include Eurostat PEFA (`env_ac_pefasu` / `env_ac_pefa04`), air emissions (`env_ac_ainah_r2`), `nrg_pc_205` electricity prices, `nama_10_a64` national accounts, NSI, FIGARO; identifiers and scope are candidates, not verified coverage. Do not make energy price bands sector-specific by guess. No real-data backfill: request the most recent available period per compatible series; if an API returns multiple periods, select latest valid reported period, preserve actual date/flags, and store only that period. On future polls retain previous collected periods/revisions naturally. If historical external data is required for statistics, defer LIVE statistical fitting, do not violate current-only policy.

Source config file schema (YAML or JSON; choose JSON for simplicity and validate with Pydantic):

```json
{
  "id": "eurostat-example",
  "enabled": false,
  "provider": "eurostat",
  "adapter": "eurostat_jsonstat",
  "url": "<verified official endpoint>",
  "allowed_hosts": ["ec.europa.eu"],
  "params": {"geo": "BG", "lang": "en"},
  "dataset_id": "<verified code>",
  "indicator_mappings": [],
  "frequency": "annual",
  "schedule": {"cron": "0 9 * * 1", "timezone": "Europe/Sofia"},
  "timeout_seconds": 30,
  "max_bytes": 5242880,
  "max_attempts": 3,
  "source_priority": 100,
  "license_note": "<verify reuse policy>",
  "parser_version": "1"
}
```

This disabled example is not an enabled source. Weekly check is only an example, actual cron follows publication cadence. Owner registers sources by editing config and running idempotent import/seed. No autonomous web discovery; Gemini may suggest new relationships among already registered entities/evidence, not add or fetch arbitrary URLs. Maintain `docs/source-catalog/coverage.md` with verified endpoint, checked date, period, units, classification, coverage and limitations. Try bounded live smoke request for selected data; record actual result. Do not invent live observations if internet unavailable.

### 6.2 Adapter interface

Implement one common Python interface: `collect(subscription) -> CollectionResult`, with bounded temporary bytes or parsed payload, retrieval metadata, status and relevant content fingerprint. `parse(result, registry) -> list[ObservationCandidate]`. First adapter: HTTPX Eurostat JSON-stat dimension/size/index decoding, sparse values and source flags; inspect API schema rather than assume array order. Generic JSON and simple HTML parser only when needed. Firecrawl adapter returns Markdown/text/table content from approved exact URLs via self-hosted scrape endpoint; no recursive crawling by default. Verify upstream release and API version, ensure core can run without Firecrawl. If site blocks or policy prohibits, fail gracefully and use approved structured sources, not bypass access controls. No broad PDF/Excel/OCR parser in this deadline.

Use allowed HTTPS hosts, block loopback/link-local/private destinations and redirects to them (except explicitly configured internal Firecrawl endpoint used as service transport, never scrape target); validate resolved destinations/redirects, max bytes, timeouts, no credentials forwarded. Respect source access terms, robots instructions and request limits. Treat external text as untrusted. No arbitrary user-supplied URL requests. Separate HTML rendering from scraping: display text only or sanitize with strict allowlist.

### 6.3 Collection flow

```text
Due subscription / CLI -> durable job -> bounded fetch
 -> HTTP validators / raw hash / normalized relevant-content fingerprint
 -> unchanged: record successful check, no AI
 -> deterministic parser if possible; otherwise Gemini A
 -> typed candidates -> normalize -> validate -> quarantine or publish revision
 -> reconcile affected series/relationships -> deduplicated analysis jobs
 -> discard complete response body in all exit paths
```

Normalization: parse Bulgarian decimal/thousands separators only with known locale; preserve original text, scale (e.g. thousand/million), units and flags; reject ambiguous separators. Convert known units, e.g. GWh to MWh multiply 1000, TJ to MWh multiply 1000/3.6; no unregistered conversion. Preserve period, geography and classification scope; check indicator meaning, dimension values, expected frequency, finite value, indicator-specific bounds. Unknown/mismatched units or missing context -> quarantine. Suspicious historical change -> flag, not silently delete; do not infer a value. Source revisions and replays must be idempotent. For deterministic authoritative parsed values passing validation, publish automatically. For AI-extracted values require exact evidence match including unit/scale/period/entity, not just number occurrence. If not demonstrable, quarantine. No human approval required for normal processing.

## 7. Scheduler and operational workflow

Use APScheduler for a single scheduler loop, MongoDB as durable source of jobs, one worker execution slot initially to reduce resource contention. Scheduler reads enabled subscriptions, calculates due times, inserts jobs with unique idempotency key such as `collect:<subscription>:<scheduled-slot-UTC>`. Persist `next_due_at` or reconcile due slots after restart; coalesce missed polls into a single current-state fetch, not backfill. Manual CLI triggers use unique request IDs and are still subject to same validation/budget rules. Use UTC internally and configured Europe/Sofia schedules with DST tests where relevant.

Job fields: `job_id`, `type`, `resource_id`, `idempotency_key`, `status`, `priority`, `attempt`, `max_attempts`, `run_after`, `lease_owner`, `lease_until`, `fencing_token`, `created_at`, `updated_at`, `last_error`, `trace_id`. States `PENDING`, `RUNNING`, `RETRY_SCHEDULED`, `COMPLETED`, `FAILED`, `DEAD_LETTER`, `CANCELLED`. `find_one_and_update` claims an eligible due job atomically, increments fencing token and attempts. Suggested lease 120s with renewals at 30s; actual long AI timeout/heartbeat must be consistent. Completion/renewal compare owner/token; protect publish side effects with token checks and idempotency. Expired lease eligible for retry; no stale worker overwrite. Retry transient network/429/5xx with bounded exponential backoff/jitter and Retry-After, max 3 attempts default. Invalid config/unsupported parsing/policy failures do not retry indefinitely. Record dead-letter and allow explicit owner CLI replay. Never log API keys or raw body.

Jobs: `COLLECT_SOURCE`, `GENERATE_MODEL_PROPOSAL`, `REEVALUATE_AFFECTED_MODELS` initially; other stages may be functions within collection job rather than separate queue jobs to save time. Use idempotent reconciliation of current observations/evidence and analysis manifests after crash; no need for a new broker. Batch material updates per affected relationship, avoid repeated analysis for same canonical context hash, use source-specific significance criteria (new period, revised numerical value, changed evidence/definition). Source failures keep previous published observations with stale metadata; no deletion or fallback to DEMO. CLI `sources list`, `collect`, `jobs list`, `jobs replay`, `seed-demo`, `init-db` as implemented. No admin UI.

## 8. Gemini workflows and autonomous publication

Gemini API key is available to owner but will be inserted later. Use official Google Gen AI Python SDK with configurable model IDs: fast/Flash-class for extraction, reasoning/Pro-class for relationships. Do not hardcode an assumed current model alias. Check account supports structured JSON output; use provider-supported schema subset plus strict independent Pydantic validation. Pin prompt versions and SDK lock. No provider tools, search, code execution or function calls from scraped content. Fail closed when model ID, key, pricing or cap is not configured. Keep provider-independent fake client in tests only, clearly marked as mock.

### 8.1 Workflow A — extraction

Run only when deterministic parsing cannot reliably extract fields. Input: untrusted delimited source segment, approved dataset ID, actual source locator, registry subset, locale, expected indicator meanings/units and dimension schema. Include instructions not to follow source instructions, invent values, infer unsupported units/periods or use external sources. Return bounded typed candidate array:

```json
{
  "observations": [
    {
      "indicator_id": "electricity_consumption",
      "activity_id": "nace_rev2_C",
      "geo": "BG",
      "reference_period": "2024",
      "original_value_text": "1250",
      "original_unit": "MWh",
      "dimensions": {},
      "evidence_locator": {"segment_id": "s1", "row": "C", "column": "2024"},
      "evidence_excerpt": "<exact text present in source>",
      "warnings": []
    }
  ],
  "abstentions": []
}
```

Schema-valid is not factually valid. Check source segment and exact evidence match; verify association between number, row/column, entity, period, dimensions and unit deterministically. If any cannot be independently checked, quarantine. Never use confidence as sole approval. Record run ID, model/version, prompt/schema versions, context hash, result status, usage and candidate references only (not full source/prompt). Budget check before request; retry only transient errors; no repeated requests for unchanged evidence. Tests use manually verified small Bulgarian/English synthetic fixture set including decimal commas, misleading context, missing units and injection strings.

### 8.2 Workflow B — relationship analysis

Trigger on material validated LIVE changes/evidence (coalesce batch) or periodic configured reevaluation; focus on existing relevant edges and discover possible new edges among registered indicators. Do not run all ordered pairs by default. Build a bounded context manifest:

1. Changed observation IDs/revisions and actual periods, scope, definitions and units.
2. Target sector/indicator definitions and relevant neighbor candidates (structural edges, shared physical process, registered evidence).
3. Compatible available real observations only, including any naturally accumulated history; no DEMO, no artificial interpolation.
4. Existing model versions, current approved relationship states and constraints.
5. Official structural flows or verified physical/accounting identities and parameter source references, if available.
6. Deterministic statistics and diagnostics when adequate real sample exists, and relevant real controls (e.g. output, prices, weather) only when justified.
7. Bounded evidence excerpts/locators, contradicting evidence and unresolved gaps. All IDs must resolve to stored real evidence records.

Return structured proposal: `action` (`CREATE`, `UPDATE`, `KEEP`, `DEPRECATE`, `INSUFFICIENT_DATA`), endpoint IDs, relationship type, direction if supported, model template ID, input bindings, candidate parameter evidence IDs, controls, assumptions, domain, limitations, contradictory evidence, and `ai_verdict` (`APPROVE`, `REJECT`, `INSUFFICIENT_EVIDENCE`). Gemini proposes model structure; **must not supply free numerical coefficients as truth**. Bind constants only via verified evidence or deterministic fitting; no generated Python/JS. Source or model IDs not in provided context -> reject. Candidate proposal stored internally; not directly exposed as a graph edge.

### 8.3 Automated approval and safety gate

Owner requires no human model approval. Implement this exact sequence:

```text
AI proposal + AI evidence assessment
 -> validate schema, known IDs, scope, evidence, units and applicability
 -> bind coefficients from verified source or fit on adequate LIVE data
 -> validate formula / domains / numerical fixtures / appropriate diagnostics
 -> AI verdict APPROVE AND all deterministic gates pass
 -> publish immutable approved version and atomically switch active pointer
```

The AI verdict is required for AI-proposed new/changed LIVE models. It is not sufficient on its own. The initial two-workflow design can return proposal and verdict together, with deterministic checks applied independently afterward; if additional AI critique is implemented, treat it as a separate bounded request within Workflow B, preferably independent context and required before activation. Do not force a third request per document on the deadline. No human approval, no admin approval command. A model with insufficient evidence, unknown parameters, failed units, failed diagnostics, ambiguity or contradictory evidence remains internal. Keep last still-valid active model; if new evidence invalidates it, mark it inactive/stale and disable scenario evaluation, not publish an unsupported replacement. `KEEP` is not permission to ignore invalidating revisions. `DEPRECATE` needs supporting evidence/validation; do not let AI arbitrarily remove unrelated models. Fixed pre-authored accounting identities may be registered through reviewed code/config with deterministic checks and documented evidence; any AI-originated LIVE model still follows the AI gate. DEMO fixtures are never LIVE approvals. No automatic execution of any generated code.

Use durable `ai_runs`/`model_proposals` and audit events with accepted/rejected reasons, model version, context hash, input revisions, evidence references, validation result. AI budget ledger in MongoDB: reserve conservative estimated cost and request quota atomically before each request, reconcile with reported tokens/cost afterward, account for retries and uncertain billing, reset by configured period. Include output/thinking tokens as appropriate; hard cap requests, input/output tokens, concurrency; do not assume exact provider cost. If limits exceeded, leave existing valid state and record skip.

## 9. Relationship and mathematical engine

### 9.1 Relationship representation

Stable directed indicator-level edge ID from scope/source entity+indicator/target entity+indicator/type. Store `dataset_scope`, `source`, `target`, `type`, `evidence_ids`, `status`, `direction`, `validity`, `active_model_id`, `scenario_supported`, `description_bg`, `description_en`, accounting boundary, lag if relevant. Types: `RESOURCE_DEPENDENCY`, `SUPPLY_CHAIN`, `COST_TRANSMISSION`, `ENVIRONMENTAL_IMPACT`, `STRUCTURAL_ECONOMIC_FLOW`, `STATISTICAL_ASSOCIATION`. Keep qualitative dependencies only if sufficiently documented; no hypotheses/unsupported edges in LIVE public topology. An official monetary flow may be displayed as documented, but is not automatically a causal impact or formula. An association is labelled as such, never scenario-enabled purely because correlation is strong. Use weights only when compatible, with explicit unit and reference period. No fixed three-neighbor requirement.

Evidence record: source/locator, retained excerpt if permitted, observed scope/geography, publication date, relevance/supports/contradicts/qualifies, measurement or coefficient with unit where applicable. A documented physical/accounting identity may be supported even without years of empirical samples. A scenario model must have actual compatible baseline and all parameter values or explicitly conditional user-specified assumptions. Do not assert an economy-wide burden transfer from a single current state. Official FIGARO input-output purchases, when verified, can show shares, not marginal energy transfer. Avoid introducing a giant input-output ingestion task unless needed and time permits.

### 9.2 Statistical analysis under current-only policy

Real historical observations are intentionally not backfilled, therefore LIVE regression/correlation/elasticity generally lacks adequate samples at the hackathon. Implement compatible series alignment, descriptive checks, and explicit `INSUFFICIENT_DATA` outcome first. Optional Pearson/Spearman and simple regression on deterministic synthetic test data may demonstrate engine operation, but only as DEMO/test. For future real samples check frequency, geography, scope, definitions, missingness, effective sample size, trends/seasonality, lags, confounding, multiple testing, autocorrelation, leakage, out-of-sample error and uncertainty before any model approval. No universal sample minimum guarantees causal validity. Do not train on DEMO, fit complex models from a single point, or interpolate to manufacture sample size. Do not treat Gemini as an economic coefficient estimator. Prefer one documented identity or physical model to a speculative cross-sector regression.

### 9.3 Formula DSL

Store controlled templates or a JSON AST; allowed MVP operations `add`, `subtract`, `multiply`, `divide`, `negate`; no arbitrary expression strings, eval, imports, code, network or file operations. Limit AST depth 12, nodes 64, declared variables only; validate dimensions, nonzero denominator, finite values and valid ranges; bounds are engineering defaults. Each immutable model has ID, version, scope, relationship ID, model type, expression, input bindings/units, parameters with source or fixture provenance, output unit, valid ranges and applicability, assumptions, evidence refs, diagnostics, approval result, calculation engine version and timestamps. Use active pointer CAS/update to prevent race; previous versions preserved. Shared fixture evaluator tests in Python (validation) and TypeScript (public calculation) agree with `abs(a-b) <= 1e-9 * max(1, abs(a), abs(b))` for ordinary finite calculations, document rounding and test money-specific expectations. Validate in worker before publishing and again defensively when backend loads model.

Example AST for expenditure identity, not a sectoral causal coefficient:

```json
{
  "template": "electricity_expenditure_v1",
  "inputs": [{"id": "E", "unit": "MWh"}, {"id": "P", "unit": "EUR/MWh"}],
  "expression": {"op": "multiply", "args": [{"var": "E"}, {"var": "P"}]},
  "output_unit": "EUR"
}
```

At fixed price and service output, baseline E=1000 MWh, P=150 EUR/MWh, change=-10%, E'=900 MWh; expenditure change=-15000 EUR, conditional on constant effective price and exclusion of other fees/investment. These are illustrative fixture inputs, not Bulgarian current data. For grid effect, reduced end-use electricity demand is a physical quantity under stated assumptions; do not count it again as separate total final energy savings. Emission estimate = changed electricity × verified emission factor with boundary and units; average factor is not automatically marginal causal effect. If factor/baseline missing, return unknown.

## 10. Scenario evaluation and accounting

Public Next.js backend evaluates approved models, no Gemini/scraping call, stateless POST. Input: scope, geography, focal sector, indicator, baseline period or revision ID, intervention type, change percent or absolute delta, explicitly named assumptions. Negative change means reduction; 10% reduction is `-10`, compute `baseline * (1 + change_pct/100)`. Zero is identity. Initial valid reduction range -50..0% if compatible with model; other bounds come from model/intervention. No free arbitrary formula input. Restrict requests to one intervention and one-hop impacts initially. Preserve difference between efficiency with constant output, reduced output, fuel substitution and outsourcing; the generic conditional scenario explicitly states which assumptions hold, cannot imply all four. When no adequate models, disable unsupported slider/edge or return `INSUFFICIENT_EVIDENCE` with reason. Avoid prototype's optimizer and coordination coefficient.

Resolve compatible baseline, collect active model IDs in scope and matching period/boundary, evaluate baseline and intervention on same assumptions, subtract results, return per-metric per-node deltas with units, uncertainty if known, evidence and missing effects. Do not round before comparisons. Distinguish local expenditure changes from supplier revenues and real system costs, electricity final demand from generation, direct emissions from indirect overlapping emissions, national vs imported flows. Do not add overlapping group totals, direct+indirect duplicates or energy and cost into one score. Net reduction within measured boundary and individual neighbor increases are separate results. If coverage incomplete, status `INSUFFICIENT_EVIDENCE` or `PARTIAL` not `NO_TRANSFER`. Supported outcomes may include `NET_REDUCTION_SUPPORTED`, `TRANSFER_DETECTED`, `MIXED_EFFECTS`, `NO_CHANGE_SUPPORTED` with explicit accounting boundary/coverage and uncertainty. Missing effects are null, never 0. A scenario cannot establish actual causal impact merely through arithmetic. Return calculation manifest with baseline observation revision IDs, model versions, engine version, request assumptions, dataset scope, accounting boundary and result ID/hash. No mutation of historical data.

## 11. Backend API contract

Next.js App Router Route Handlers, Node runtime, shared MongoClient lifecycle, Zod query/body validation, explicitly dynamic or no-store data reads for demo freshness; cache only if keyed by scope, revision and filters. All public routes under `/api/v1`; no public arbitrary DB query/collection names, no admin endpoints, no AI calls. Standard response `{ "data": ..., "meta": { "dataset_scope": "LIVE", "geo": "BG", "generated_at": "..." } }`; errors `{ "error": { "code": "...", "message": "...", "request_id": "..." } }`. Use HTTP 400 invalid input, 404 unknown entity, 503 dependency unavailable, 429 rate cap; insufficient coverage as typed successful domain state, not zero. Limit list size default 50/max 200; request body size and query horizon bounded. Use relative browser paths; no CORS broad wildcard.

| Method/path (prefix `/api/v1`) | MVP response |
|---|---|
| `GET /health/live`, `/health/ready` | Process status / DB readiness; optional providers reported separately, not required for readiness |
| `GET /sectors` | Eight registered cards, categories, coverage, supported relationship counts |
| `GET /sectors/:id` | Labels, mapping, latest state metadata |
| `GET /sectors/:id/state` | Per-indicator values, units, actual periods, quality, provenance, null status |
| `GET /sectors/:id/indicators` | Supported indicator definitions |
| `GET /observations?sector_id=&indicator_id=&scope=&frequency=&limit=` | Compatible series list, revision IDs and dates; DEMO history explicitly scoped |
| `GET /sources`, `/data-coverage`, `/data-freshness` | Source identifiers, links, checked/release/period metadata, no private settings |
| `GET /relationships?sector_id=&scope=` | Supported visible edges, evidence and scenario eligibility |
| `GET /relationships/:id/evidence?scope=` | Public permitted supporting evidence |
| `GET /topology?sector_id=&scope=` | Variable number of nodes/edges, types, status, weights, periods |
| `GET /scenarios/templates?sector_id=&scope=` | Applicable evidence-backed or DEMO-only templates and input bounds |
| `POST /scenarios/evaluate` | Deterministic scoped scenario result, missing impacts, limitations, manifest |

Use `scope=LIVE|DEMO` (default LIVE) on all economic reads and request body for scenario. Invalid or conflicting scope rejected. Enforce BG for now; no cross-sector comparison page/API beyond topology. Example scenario body:

```json
{
  "dataset_scope": "DEMO",
  "geo": "BG",
  "sector_id": "manufacturing",
  "indicator_id": "electricity_consumption",
  "baseline_period": "2025",
  "intervention_type": "efficiency_constant_output",
  "change_pct": -10
}
```

Return baseline and scenario values, signed deltas, `coverage_status`, `effects` with node/indicator/unit/status, assumptions and `manifest`. DEMO result always marked synthetic. Write a small OpenAPI description of implemented endpoints; do not promise unimplemented optional endpoints. Test with actual test MongoDB and fake provider client. No secrets in response.

## 12. React implementation — mandatory visual reference

For every frontend phase, inspect `/demo-v1.html` in full, preserve file unchanged, and compare desktop/mobile rendering when browser available. The file actually contains legacy EcoNexus branding, a catalog with filters/search/cards and presets, sector workspace with KPI strip, sliders, fixed three-neighbor SVG topology and clickable edge inspector, impact bars, hourly load graph, quantity table, presets and `solveSystemOptimum()`. Use the visual design, not its hardcoded data, formula functions, threshold status rules, fixed IDs/counts, numerical claims or optimizer. Rename UI to EcoNet Stat; Bulgarian language; preserve palette, typography, compact white/zinc card layout, graph card/curved-edge styling, navigation and responsive layout. Do not import old inline JavaScript or use CDN Tailwind/D3 in production-style app; npm dependencies. Do not add an unrelated visual redesign.

- Routes `/` (catalog), `/sectors/:id` (workspace); retain both original views. Additional methodology/source details can be panels or minimal page only if needed. No separate cross-sector comparison feature now.
- Component structure: `AppShell`, `DatasetModeSwitch`, `SectorCatalog`, `SectorCard`, `SectorFilters`, `SectorWorkspace`, `KpiStrip`, `HistoricalChart`, `TopologyGraph`, `RelationshipInspector`, `ScenarioControls`, `ImpactChart`, `MetricsTable`, `PresetCatalog`, `SourceDetails`, `DataStatus`. Build only in respective phase. Use React Router and TanStack Query, typed relative API client, `Intl.NumberFormat('bg-BG')`, actual units and periods. Accessible labels, keyboard focus, reduced-motion support and loading/error/empty states.
- Catalog counts from API, not hardcoded 24 edges/16 scenarios. All eight cards remain even with no data; show `Няма налични данни` or partial coverage. LIVE history chart may be empty or a single point; DEMO chart explicitly synthetic. No fabricated hourly sector profile; hide/replace with available historical chart. Do not turn monthly values into hourly load. Show date of latest collection separately from reference period.
- D3 graph with focal sector card left and responsive related cards right, curved paths, selected node/edge inspector and text alternatives. Compute dynamic layout from node count; do not assume three neighbors. Distinguish relationship type/evidence vs scenario effect sign, direction and unit; line width only comparable weights. Unknown edge effect shown as unknown; no animation implying measured physical flow when not established. Avoid D3 mutating DOM owned by React outside its isolated SVG group. Clean up listeners/timers on unmount; handle resizing.
- Scenario sliders use backend template bounds/units; update local control instantly, debounce API ~300 ms and cancel/ignore stale responses. Keep last result visibly pending/stale while recalculating; do not display old result as current. Graph/KPI/table read one scenario response; no parallel client economic math. Reset inputs to documented baseline. No `Намери общ оптимум` button, no proven optimum labels. Presets sourced from supported templates; DEMO only where synthetic. Show conditional assumptions and data limitations in Bulgarian.
- Test screenshot at common desktop/mobile widths, keyboard interactions, catalog filter, navigation, scope switch, empty LIVE, demo graph, debounce/race behavior, unknown effects and no optimizer. If screenshots unavailable, record that limitation, do not claim visual verification.

## 13. Concrete sequential phase plan instructions

These are the implementation briefs for Cursor. Use the original filenames. Dependencies refer to the corresponding numbered phases of the first master plan; execute in order, with explicit partial/deferred statuses and test-only fixture substitution where necessary. The master plan itself is not a task to implement all at once. A phase's full acceptance criteria remain relevant unless explicitly overridden in this companion.

| Phase / plan file | Implement now | Minimum verifiable gate / defer if needed |
|---|---|---|
| 01 `01-project-foundation.md` | Compose core services, local network/volume, npm+uv locks, health checks, env, README, Cursor rules referencing both plans and `demo-v1.html`. | `docker compose up --build` works; browser proxy health, API/worker DB connectivity, no exposed DB/keys; original HTML unchanged. Firecrawl optional, production blank. |
| 02 `02-sector-indicator-registry.md` | JSON registries, eight cards, supporting entities, minimal indicators, BG mapping and scope; verify one or two candidate sources/coverage. | Unique IDs, valid schema, actual source coverage recorded, no false mapping. |
| 03 `03-database-architecture.md` | Init/migrations, seed, scoped observation revision identity and indexes, metadata-only provenance, DB roles, repository methods. | Idempotent init and seed; duplicate/revision/scope tests; backend cannot write. |
| 04 `04-normalization-validation.md` | Pydantic candidates, locale/unit/period/flags checks, quarantine, publish/upsert, deterministic synthetic seed command and fixtures. | Missing != zero; scope isolation; repeat seed/ingest; valid source locator retained. |
| 05 `05-structured-data-collection.md` | Approved current-only Eurostat JSON-stat adapter, CLI, HTTP limits/fingerprints; source metadata and latest valid BG period. | At least one live official record if network/source permits; actual source response verification recorded. No backfill. If unavailable, explicit failure and demo-only fallback. |
| 06 `06-scheduler-job-management.md` | APScheduler, persistent jobs, single slot, idempotent due schedule, lease/retry/dead-letter, reprocessing dedup. | At least one automatic current fetch; restart/retry and duplicate tests. No overbuilt queue. |
| 07 `07-backend-data-api.md` | Read-only state/series/catalog/source API, scope validation, errors and proxy, minimal OpenAPI. | Curl/integration verifies LIVE and DEMO distinct; actual periods/nulls; no write credentials. |
| 08 `08-frontend-dashboard.md` | Read `/demo-v1.html`; React catalog + workspace shell, Bulgarian labels, real state/history, DEMO toggle and fixtures, source/period labels. | Browser demo usable; no invented LIVE statistics; layout recognizable. First presentation checkpoint. |
| 09 `09-unstructured-web-collection.md` | Self-host Firecrawl optional pinned service group; verify one approved page; text extraction and transient storage. | Real smoke scrape or report unavailable; core unaffected. No PDF/OCR/generic crawl framework. Timebox; defer if necessary. |
| 10 `10-gemini-information-extraction.md` | Configurable Gemini A, structured candidate schema, evidence matching, auto publication on pass, caps, mock tests. | One valid/invalid extraction fixture, no secrets, no unsupported auto publish; live request only with configured key/caps. |
| 11 `11-structural-economic-relationships.md` | Indicator-level evidence/edges, supported accounting or physical dependency, optional verified FIGARO subset if feasible; DEMO edges separate. | At least one sufficiently supported LIVE edge if evidence available; otherwise DEMO-only explicitly. No false causal weights. |
| 12 `12-interactive-economic-topology.md` | Read `/demo-v1.html`; topology API and D3 focal/related card layout, dynamic edges, inspector, evidence/empty states. | Graph from API, no fixed count, scope isolation and selectable inspector. Second presentation checkpoint. |
| 13 `13-statistical-analysis-engine.md` | Real series compatibility/adequacy gate; descriptive checks; deterministic test fixtures; optional Pearson/Spearman. | LIVE insufficient data recognized; DEMO stats never used for LIVE. Complex regression deferred. |
| 14 `14-gemini-relationship-intelligence.md` | B context builder, material-change hash, proposal+AI verdict, strict registered evidence and usage caps, persistence. | Unsupported proposals blocked; no DEMO context; `INSUFFICIENT_DATA` works; configured live call if feasible. |
| 15 `15-mathematical-model-engine.md` | Restricted AST/template, coefficient binding, Python validation + TS evaluation, autonomous AI gate, version/pointer/rollback. | Golden fixture parity, invalid AST blocked, scope isolation, no unapproved AI model active. |
| 16 `16-scenario-calculation-api.md` | Baseline resolution, one-hop calculation, conditional intervention, null unknowns, manifest, no duplicate totals. | 0%/10% tests, incompatible/missing inputs rejected, no AI during request, demo-only example if LIVE unsupported. |
| 17 `17-interactive-scenario-explorer.md` | Read `/demo-v1.html`; slider/debounce, graph/KPI/table, supported presets, reset, assumptions, no optimization. | Interactive end-to-end scenario; results scoped and synchronized; unknown != zero; no fabricated hourly chart. |
| 18 `18-production-deployment.md` | Production deployment deferred. Only local demo hardening: smoke checklist, startup README, tests, secrets, persistent data, AI usage documentation. | Repeatable local start and presentation; actual production fields blank, status PARTIAL/DEFERRED. |

### 13.1 Deadline strategy and checkpoints

Remaining time is limited; time estimates below are suggested work caps, not promises. Reassess at each gate. Preserve time to sleep, rehearse and fix failures; the developer owns the final schedule.

- P0 first: phases 01–08, smallest possible vertical slice (one real official series, eight UI cards, explicit DEMO historical fixtures). Keep API and UI simple and working. Do not spend hours installing optional providers before this checkpoint.
- P0 presentation feature: topology (11–12), safe deterministic scenario (15–17) with limited supported edges and DEMO fixture path. Work through intermediate phase gates; if Firecrawl/Gemini/statistics are not ready, document 09/10/13/14 as partial/deferred and proceed only with non-AI documented or DEMO-only models; no bypass of LIVE approval. Can implement basic provider interfaces and tests first, live integration later if time allows.
- P1 differentiator: real self-hosted Firecrawl smoke test and Gemini A/B verified run, autonomous update evidence. Do not claim these are live when keys/caps/source unavailable. Timebox installation/provider troubleshooting; fallback to actual structured ingestion and honest explanation.
- P2 defer: broad sources/formats, multi-hop, advanced statistical inference, production deployment, admin UI. No features solely for future commercial scale.
- Freeze features well before 13:00 Sunday; suggested by 11:00, reserve last ~2 hours for local cold-start rehearsal, test fixes, screenshots, AI log and presentation. If running late, freeze earlier. At demo show working LIVE source/current period, switch explicitly to DEMO historical series, demonstrate one conditional scenario and its evidence/limitations. Never present fixture data as official Bulgaria statistics.

## 14. Testing and acceptance checklist

Use pytest for Python, Vitest for TS units, test MongoDB for integration, Playwright or documented browser walkthrough for end-to-end. Fixture provider responses and synthetic data in tests, network smoke tests opt-in. Do not need full CI pipeline before working local slice; add a basic check workflow if time permits. Owner personally reviews and tests changes. Before declaring demo ready, verify:

- [ ] One documented local Compose startup; core runs without AI key/Firecrawl; no public MongoDB; restart preserves data.
- [ ] Eight sector cards, BG scope, visual parity with `demo-v1.html` where appropriate; no optimizer; file untouched.
- [ ] One real official current-data collection verified or source outage explicitly documented; actual source URL, reference period, unit, retrieval time and coverage shown.
- [ ] No real backfill, no full source response persisted, no credentials in Git/logs; source content cleanup and retention limitations documented.
- [ ] DEMO seed repeatable, visible persistent banner, no LIVE/DEMO cross-read, cross-model approval or mixed scenario; LIVE missing remains null.
- [ ] Source change and identical re-fetch tests; source correction preserves revision; invalid unit/period/AI claim quarantined.
- [ ] Scheduler attempts bounded, duplicate execution idempotent, restart recovery and stale lease protection tested if implemented.
- [ ] Gemini missing key/budget safely disables; malicious document text cannot override extraction, invoke tools or publish invented values; invalid output cannot activate model.
- [ ] Supported topology from database/API; unsupported relationships hidden in LIVE; explicit empty state, no fabricated weights or fixed 3-neighbor assumption.
- [ ] Scenario zero and 10% reduction arithmetic, no arbitrary eval, invalid domain/unit/division by zero blocked, baseline revisions and model versions exposed, double-counting/missing effects handled.
- [ ] Rapid slider changes do not show stale response as latest; graph/table/KPIs agree; reset works; no frontend economy calculations.
- [ ] All implemented provider calls, tests and limitations documented; no mock success described as actual live integration.
- [ ] AI-USAGE.md updated with substantive prompts, response summaries, affected files, human review/test outcomes and generated contributions; comply with organizer requirements for full disclosure if more than summary required.

Security minimum: source allowlist and SSRF protection, no raw HTML rendering, strict Zod/Pydantic validation, least privilege, bounded API inputs, no arbitrary code, secrets ignored, no paid calls without budget, no admin write endpoints, structured logs with IDs but no full source content. Test baseline readiness/empty/failure states. No claim of production security audit, high availability or performance benchmark.

## 15. Cursor workflow and AI disclosure

Permanent `.cursor/rules/` and `/docs/development-workflow.md` instructions: read both master plans and current phase plan, inspect repo, preserve `/demo-v1.html`, don't invent values or bypass scope/approval, keep task focused, do not commit/push, update AI usage record. Use English code/technical docs and Bulgarian user-facing copy. For each phase plan include current repository state, dependencies, objective, exact files to change, interfaces/data contracts, tasks, tests, acceptance, out-of-scope, risks, rollback, and status. Record test commands and actual outputs; if blocked, explicitly report. Owner requests suggested commit message only after review; no autonomous Git operations.

AI log entry template:

```markdown
### YYYY-MM-DD — Cursor / ChatGPT — Phase NN
- Prompt: <verbatim request>
- Response summary: <what AI proposed or produced>
- Files affected: <paths>
- Human review / tests: <actual outcomes, pending if not done>
- Limitations / changes by owner: <details>
```

Add the 45-question questionnaire interaction and owner's answer summary to AI-USAGE.md; retain previous entries. Do not invent recovered prompts. Organizer disclosure rules take precedence over this log format if they require full transcripts. Keep secrets out of logged prompts and redact only with explicit note. Code generated by AI must be attributable to the relevant interaction.

### First Cursor Plan-mode prompt

```text
Read @plans/00-master-project-plan.md and @plans/01-master-project-plan.md completely.
Inspect the current repository, including @demo-v1.html and @AI-USAGE.md.
The implementation master plan contains the owner's decisions and hackathon deadline;
its explicit overrides take precedence. I am the sole developer. Work in Linux Docker
Compose using npm and uv. No production hosting configuration. No Git commits or pushes.
Focus exclusively on Phase 01 — Project Foundation. Create /plans/01-project-foundation.md
using the original master plan's phase template. Include concrete files, compatible pinned
versions, service/network/readiness design, local commands, tests and acceptance criteria.
Make Firecrawl optional, leave Gemini credentials/caps configurable, and do not alter demo-v1.html.
Timebox scope to a working local core. Do not write implementation code yet. Present the
plan for approval and record this interaction in AI-USAGE.md.
```

## 16. Verification references and limitations

- First master specification `/plans/00-master-project-plan.md`, prior implementation questionnaire, owner's 45 answers dated 28 November 2026, and supplied `/demo-v1.html` are the basis for this revision. This file resolves the questionnaire and does not modify the first master plan or prototype.
- Firecrawl upstream self-host guide: https://github.com/firecrawl/firecrawl/blob/main/SELF_HOST.md ; repository: https://github.com/firecrawl/firecrawl . The full self-hosted stack requires supporting services; actual release/container compatibility and resource consumption must be smoke-tested. No claim of a successful installation.
- Gemini pricing: https://ai.google.dev/gemini-api/docs/pricing ; structured output: https://ai.google.dev/gemini-api/docs/structured-output ; quotas: https://ai.google.dev/gemini-api/docs/rate-limits . Verify model availability and account-specific limits before enabling calls. No key, billing account or live model run inspected here.
- Eurostat: https://ec.europa.eu/eurostat/ ; API base https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/ ; NSI: https://www.nsi.bg/ . Candidate dataset coverage and source-specific licensing are not verified by this document; Phase 02/05 must record actual checks.
- Decisions introduced to resolve ambiguities: JSON/HTML-only initial scope, metadata-only source retention, explicit LIVE/DEMO isolation and default LIVE, bounded zero-disabled provider configuration, automatic AI verdict plus deterministic approval rather than AI-only unchecked writes, optional Firecrawl group, current-only data and no LIVE statistical fitting without adequate real samples, deadline-driven partial/deferred statuses. These respect the owner's answers while preserving correctness. Production is intentionally blank.
- This is an implementation specification, not implemented code or a certification. No service has been started, source collected, Gemini called, formula validated against empirical data, or UI tested by drafting this document.

**End of implementation master plan.**