# EcoNet Stat — Local Operations Runbook

**Audience:** project owner (hackathon demo on one Linux host)  
**Scope:** localhost Docker Compose only. Public production is **DEFERRED** (see [`plans/18-production-deployment.md`](../plans/18-production-deployment.md)).

## Network posture

| Service | Host exposure |
|---------|----------------|
| `frontend` | `127.0.0.1:5173` only |
| `backend` | none (internal) |
| `worker` | none |
| `mongodb` | none |

API is reached via Vite proxy: `http://127.0.0.1:5173/api/v1/...`

The React app is the product UI. [`demo-v1.html`](../demo-v1.html) is an immutable design reference in the repo — **not** served by Compose.

## Cold start

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
./scripts/smoke-local.sh
```

If smoke fails on empty DB, run the seed chain below, then smoke again.

## Database migrations and seeds

The baseline series (all eight sectors, 2020–2025 history), sector links and simulation registry are applied through the normal ingest pipeline — not a raw `mongorestore`. After schema:

```bash
./scripts/seed-all.sh
```

Or step by step:

```bash
docker compose exec worker uv run python -m econet_worker init-db
docker compose exec worker uv run python -m econet_worker seed-registries
docker compose exec worker uv run python -m econet_worker seed-baseline
docker compose exec worker uv run python -m econet_worker seed-relationships
docker compose exec worker uv run python -m econet_worker seed-simulation
docker compose exec worker uv run python -m econet_worker seed-models
```

`seed-baseline` expands `contracts/fixtures/sector_baseline_catalog.json` via `ingest_candidate`. Research notes: `reports/BG sector energy baselines.md`.

`seed-simulation` replaces the simulation registry from `config/simulation/` (`sector_profiles`, `neighbor_effects`, `presets`, `hourly_templates`) used by `/api/v1/simulation/*`; documents no longer in the config (e.g. retired links) are deleted. `seed-relationships` does the same for `config/relationships/sector_links.json`.

### Sector links (neighbour registry)

Links between sectors are derived from Eurostat statistics, not hand-authored. To refresh them:

```bash
python3 scripts/derive_sector_links.py --fetch   # omit --fetch to reuse research_notes/sector-links/raw/
cd backend && npx esbuild scripts/generate-simulation-golden.ts --bundle --platform=node \
  --tsconfig=tsconfig.json --outfile=/tmp/gen-golden.cjs && node /tmp/gen-golden.cjs
./scripts/seed-all.sh
```

Method and per-link evidence: [`research_notes/sector-links/README.md`](../research_notes/sector-links/README.md).

Upgrading an existing database: `init-db` applies migration `010_retire_demo_scope`, which deletes all documents of the retired DEMO dataset scope; then run the seed chain.

Simulation registry ingest (collectors / Gemini Workflow C):

```bash
docker compose exec worker uv run python -m econet_worker ingest-simulation-candidate --file /path/to/candidate.json
```

Invalid Gemini simulation candidates are written to `observation_quarantine` with `candidate_kind=simulation`. Hourly shapes must be `presentation_template` only — never claimed as official national meters.

Optional LIVE collection (requires network; may be partial for hackathon):

```bash
docker compose exec worker uv run python -m econet_worker collect --source eurostat-nrg_pc_205
```

## Presentation mode

The application serves a single dataset (API scope `LIVE`).
Walkthrough: **Промишлено производство** → scenario (−10%) → expenditure/consumption deltas.

## Backup (MongoDB)

Dump from the running container (uses root creds from `.env`):

```bash
mkdir -p ./_local/backups
docker compose exec -T mongodb mongodump \
  -u "${MONGO_INITDB_ROOT_USERNAME:-root}" \
  -p "${MONGO_INITDB_ROOT_PASSWORD}" \
  --authenticationDatabase admin \
  --db "${MONGODB_DATABASE:-econet_stat}" \
  --archive > "./_local/backups/econet_stat-$(date +%Y%m%d-%H%M%S).archive"
```

Add `_local/` to personal ignore if dumps should not be committed (repo `.gitignore` may already cover `backups` patterns).

## Restore

1. Stop writers: `docker compose stop worker backend` (optional, reduces race during restore).
2. Restore archive:

```bash
docker compose exec -T mongodb mongorestore \
  -u "${MONGO_INITDB_ROOT_USERNAME:-root}" \
  -p "${MONGO_INITDB_ROOT_PASSWORD}" \
  --authenticationDatabase admin \
  --db "${MONGODB_DATABASE:-econet_stat}" \
  --drop \
  --archive < ./_local/backups/YOURFILE.archive
```

3. Restart services: `docker compose up -d`
4. If auth/users break after a full volume wipe, re-run `docker compose up mongodb-init` once Mongo is healthy.

Persistent data lives in the `mongodb_data` Compose volume unless you remove volumes with `docker compose down -v`.

## Automated smoke

```bash
chmod +x scripts/smoke-local.sh   # once
./scripts/smoke-local.sh
```

## Frontend E2E (host, with stack up + seeds)

```bash
cd frontend
npx playwright install chromium   # first time
npm run test:e2e
```

## Secrets

- Defaults in `.env.example` are **weak** and intended for loopback-only dev.
- Change all `change-me-*` passwords before exposing the host to a LAN or internet.
- Keep `GEMINI_*` / `FIRECRAWL_*` caps at `0` or `GEMINI_ENABLED=false` unless you accept spend risk.

## Known limitations

- Frontend container runs **Vite dev**, not a production static build.
- No TLS, Nginx, or public rate limiting at the edge.
- Gemini/Firecrawl off by default. Worker scheduler enqueues collects only when `COLLECTION_ENABLED=true` (wired in `jobs/scheduler.py`); set `false` to silence Eurostat job noise.
- Resource limits: use host Docker settings if the machine is constrained; no enforced Compose caps in core profile.

## Resource guidance (informal)

On a typical laptop: allow ~2–4 GB RAM for MongoDB + backend + worker + frontend. If OOM occurs, stop optional collectors and reduce `WORKER_CONCURRENCY` to `1`.