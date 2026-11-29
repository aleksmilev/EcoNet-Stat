# Source coverage matrix (Bulgaria)

Checked during Phase 02. This file records **metadata and gaps only** — no full API response bodies.

## Legend

| Status | Meaning |
|---|---|
| verified | Smoke request returned usable values for planned mapping |
| blocked | API reachable but required slice missing (`m` / empty) |
| unverified | Registered but not smoke-tested this phase |

## MVP vertical slice (Phase 05 target)

| Path | Source | Indicator | Presentation / activity | Status |
|---|---|---|---|---|
| A | `eurostat-nrg_pc_205` | `electricity_price` | National / non-household bands | **verified** |
| B | `eurostat-env_ac_pefasu` | `electricity_consumption` | `manufacturing` → `nace_rev2_C` | **blocked** |

Path A is the first LIVE collection target in Phase 05. Path B remains registered with `enabled: false` until an alternative dataset is verified.

---

## `NRG_PC_205` — electricity prices (non-household)

| Field | Value |
|---|---|
| Checked (UTC) | 2026-11-28 |
| Endpoint | `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205` |
| Params | `geo=BG&lang=en&format=JSON&lastTimePeriod=1` |
| Latest period (BG) | `2026-S1` (half-yearly) |
| Unit in API | `KWH` (EUR/kWh in value index) |
| Display unit (registry) | `EUR/MWh` via conversion ×1000 |
| Dimensions used | `nrg_cons` (consumption band), `tax`, `currency`, `geo`, `time` |
| Dataset updated (API) | 2026-10-19 |
| Licence | Eurostat dissemination — verify reuse before LIVE publish |
| Config | [`config/sources/eurostat-nrg_pc_205.json`](../../config/sources/eurostat-nrg_pc_205.json) |

**Sample excerpt (EUR/kWh, tax included, band MWH20-499, `2026-S1`):** value index `44` → `0.1644` EUR/kWh (from sparse JSON-stat `value` map; not a national sector total).

**Limitations:** Price bands are not sector-specific NACE splits; do not map directly to presentation cards without explicit dimension policy in Phase 05.

---

## `ENV_AC_PEFASU` — energy supply and use by NACE Rev. 2

| Field | Value |
|---|---|
| Checked (UTC) | 2026-11-28 |
| Endpoint | `https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/env_ac_pefasu` |
| Params | `geo=BG&lang=en&format=JSON&lastTimePeriod=1&nace_r2=C` |
| Latest period (BG, slice) | `2024` (annual) |
| Unit in API | `TJ` |
| Target indicator | `electricity_consumption` via `prod_nrg=P26`, `stk_flow=USE_END` |
| Dataset updated (API) | 2025-12-15 |
| Config | [`config/sources/eurostat-env_ac_pefasu.json`](../../config/sources/eurostat-env_ac_pefasu.json) |

**Result:** API returned structure with `value: {}` and status flag `m` (missing) on index positions including electricity product `P26`. **No usable electricity consumption value** for manufacturing (`NACE C`) in this slice.

**Phase 05 note:** Search alternate Eurostat energy-final datasets for sector electricity before enabling consumption mapping; do not backfill or interpolate.

**Baseline series:** Until PEFA (or an alternate feed) unblocks the electricity slice, `contracts/fixtures/sector_baseline_catalog.json` remains the consumption source. Annual `co2_direct` series are derived as consumption × intensity factors in that catalog. PEFA totals by NACE (product `P00`, `P26`, `P27`, `P17`) are used for sector links — see Phase 11.

---

## Phase 09 — HTML table (fixture-backed)

| Field | Value |
|---|---|
| Source id | `html-price-table` |
| Adapter | `html_table` (direct HTTPS; no Firecrawl in Compose) |
| Coverage | `indicative_only`, `enabled: false` |
| Dataset scope | `LIVE` (source disabled; test fixture only) |
| Fixture | `worker/tests/fixtures/html/sample_price_table.html` |
| Live URL | `https://www.eea.europa.eu/...` (placeholder; live fetch optional, may 404) |
| Firecrawl | **DISABLED** — stub only; requires `FIRECRAWL_ENABLED` + base URL + request cap to enable (not deployed) |
| Config | [`config/sources/html-price-table.json`](../../config/sources/html-price-table.json) |

**Retention:** HTML body is not stored in Mongo; `source_documents` keep hash + short text excerpt only.

---

## Phase 10 — Gemini Workflow A (extraction)

| Field | Value |
|---|---|
| Source id | `html-gemini-price-extract` |
| Adapter | `gemini_extract` (HTTPS fetch + Gemini A parse) |
| Coverage | `indicative_only`, `enabled: false` |
| Default | **Gemini DISABLED** until `GEMINI_ENABLED`, key, model, and positive caps |
| CLI | `econet_worker extract --source html-gemini-price-extract` |
| Audit | `ai_runs` collection (no full prompts/sources stored) |
| Config | [`config/sources/html-gemini-price-extract.json`](../../config/sources/html-gemini-price-extract.json) |

Eurostat and deterministic `html_table` (without `gemini_fallback`) never call Gemini.

---

## Phase 11 — Structural relationships (sector links)

| Field | Value |
|---|---|
| Seed | `econet_worker seed-relationships` (replaces the set) |
| Config | [`config/relationships/sector_links.json`](../../config/relationships/sector_links.json) |
| Derivation | [`scripts/derive_sector_links.py`](../../scripts/derive_sector_links.py) → `io_*` / `phys_*` entries |
| Sources | Eurostat `naio_10_cp16` (BG use tables 2020–2022), `env_ac_pefasu` (2023), `env_ac_ainah_r2` (CO₂ 2024), `sts_*_m` (activity check to 2026-10) |
| Edges | 44 measured sector links (4–8 per sector) + 9 cost-transmission / identity links |
| FIGARO | **DEFERRED** |
| API | `GET /api/v1/relationships?scope=LIVE&sector_id=manufacturing` |

Evidence and method: [`research_notes/sector-links/README.md`](../../research_notes/sector-links/README.md).

---

## Retrieval method (Phase 02)

Smoke checks: HTTPS GET to Eurostat dissemination API (no API key). Adapters and schedulers are Phase 05+.

---

## Phase 05 LIVE collection (`eurostat-nrg_pc_205`)

| Field | Value |
|---|---|
| Worker CLI | `docker compose exec worker uv run python -m econet_worker collect --source eurostat-nrg_pc_205` |
| Config | `enabled: true`, `coverage_status: verified` |
| MVP slice | Band `MWH20-499`, tax `I_TAX`, currency `EUR`, SIEC `E7000`, `lastTimePeriod=1` |
| Parsed unit | API `EUR/kWh` → registry `EUR_per_MWh` via Phase 04 conversion |
| Activity id | `nace_rev2_C` (national non-household price band — **not** a NACE sector total) |
| Provenance | `source_documents` stores SHA-256 + excerpt only (no raw JSON body) |
| Fixture | `contracts/fixtures/eurostat_nrg_pc_205_response.json` |

**Live check (2026-11-28):** filtered request returned `0.1890` EUR/kWh for `2026-S1` BG (`collect --force` during bring-up).

Path B (`eurostat-env_ac_pefasu`) remains `enabled: false`; `collect` refuses blocked sources.