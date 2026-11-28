# EcoNet Stat

Informational economic intelligence platform for intersectoral dependencies in Bulgaria.

**Scope:** hackathon demonstration (local Docker Compose).  
**Deadline:** Sunday, 29 November 2026, 13:00 Europe/Sofia.

## Plans and workflow

| Document | Role |
|---|---|
| [`plans/00-master-project-plan.md`](plans/00-master-project-plan.md) | Product requirements, architecture, methodology, 18-phase roadmap |
| [`plans/01-master-project-plan.md`](plans/01-master-project-plan.md) | Hackathon implementation decisions and overrides (follow when they conflict) |
| [`plans/01-project-foundation.md`](plans/01-project-foundation.md) | Phase 01 approved scope and verification |
| [`docs/development-workflow.md`](docs/development-workflow.md) | Phase loop, local-dev rules, owner-only Git |
| [`demo-v1.html`](demo-v1.html) | Immutable UX/visual reference — do not modify |
| [`AI-USAGE.md`](AI-USAGE.md) | AI disclosure index |
| [`ai-audit/`](ai-audit/) | Detailed AI audit logs |

Phase plans use names like `01-project-foundation.md` (not the same file as `01-master-project-plan.md`).

## Local development (Phase 01)

**Stack:** React/Vite frontend `:5173`, Next.js API (private), Python worker (uv), MongoDB 9.0.8 replica set `rs0` (no host port). Optional Firecrawl is not part of the core Compose profile.

### Startup

```bash
cp .env.example .env
docker compose up --build -d
docker compose ps
curl -fsS http://127.0.0.1:5173/api/v1/health/ready
curl -fsS 'http://127.0.0.1:5173/api/v1/observations?scope=LIVE&limit=5'
curl -fsS 'http://127.0.0.1:5173/api/v1/observations?scope=DEMO&limit=5'
docker compose exec worker uv run python -m econet_worker health
```

`mongodb-init` runs once to initiate `rs0` and create application users. Restart it if init failed after MongoDB became healthy: `docker compose up mongodb-init`.

### Database init (Phase 03+)

```bash
docker compose up -d mongodb mongodb-init backend worker
docker compose exec worker uv run python -m econet_worker init-db
docker compose exec worker uv run python -m econet_worker seed-registries
docker compose exec worker uv run python -m econet_worker seed-demo
docker compose exec worker uv run python -m econet_worker sources
docker compose exec worker uv run python -m econet_worker collect --source eurostat-nrg_pc_205
```

Worker container runs `econet_worker run` (scheduler + job loop). Manual ops:

```bash
docker compose exec worker uv run python -m econet_worker jobs list
docker compose exec worker uv run python -m econet_worker scheduler pause
docker compose exec worker uv run python -m econet_worker scheduler resume
```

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

Gemini/Firecrawl remain disabled until configured (zero caps in `.env` = `DISABLED`).

LIVE = verified current official BG data; DEMO = labelled synthetic presentation data only (later phases).

Owner reviews, tests, commits and pushes; Cursor may suggest commit messages only.

## Firecrawl (optional, later phase)

Not started in Phase 01. When enabled, use a separate Compose profile and document the pinned upstream release after smoke test.