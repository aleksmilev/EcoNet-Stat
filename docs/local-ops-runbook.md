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

Presentation DEMO dump (all eight sectors, 2020–2025 history, relationships) is applied through the normal ingest pipeline — not a raw `mongorestore`. After schema:

```bash
./scripts/seed-all.sh
```

Or step by step:

```bash
docker compose exec worker uv run python -m econet_worker init-db
docker compose exec worker uv run python -m econet_worker seed-registries
docker compose exec worker uv run python -m econet_worker seed-demo
docker compose exec worker uv run python -m econet_worker seed-relationships
docker compose exec worker uv run python -m econet_worker seed-simulation
docker compose exec worker uv run python -m econet_worker seed-models
```

`seed-demo` expands `contracts/fixtures/demo_presentation_catalog.json` (plus any `candidate_demo_*.json`) via `ingest_candidate`. Research notes: `reports/BG DEMO sector energy baselines.md`.

`seed-simulation` upserts the DEMO simulation registry from `config/demo/` (`sector_profiles`, `neighbor_effects`, `presets`, `hourly_templates`) used by `/api/v1/simulation/*`.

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

The product UI uses a single dataset (API scope `DEMO` under the hood; no LIVE/DEMO toggle).
Walkthrough: **Промишлено производство** → scenario (−10%) → expenditure/consumption deltas.
Seeded series are presentation-scaled — not official national totals.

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