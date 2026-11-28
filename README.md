# EcoNet Stat

Informational economic intelligence platform for intersectoral dependencies in Bulgaria.

**Scope:** hackathon demonstration (local Docker Compose).  
**Deadline:** Sunday, 29 November 2026, 13:00 Europe/Sofia.

## Plans and workflow

| Document | Role |
|---|---|
| [`plans/00-master-project-plan.md`](plans/00-master-project-plan.md) | Product requirements, architecture, methodology, 18-phase roadmap |
| [`plans/01-master-project-plan.md`](plans/01-master-project-plan.md) | Hackathon implementation decisions and overrides (follow when they conflict) |
| [`docs/development-workflow.md`](docs/development-workflow.md) | Phase loop, local-dev rules, owner-only Git |
| [`demo-v1.html`](demo-v1.html) | Immutable UX/visual reference — do not modify |
| [`AI-USAGE.md`](AI-USAGE.md) | AI disclosure index |
| [`ai-audit/`](ai-audit/) | Detailed AI audit logs |

Phase plans use names like `01-project-foundation.md` (not the same file as `01-master-project-plan.md`).

## Local development

- Stack: React/Vite frontend, Next.js API, Python worker (uv), MongoDB — one Compose project.
- Optional Firecrawl is separate; Gemini/Firecrawl stay disabled until configured.
- LIVE = verified current official BG data; DEMO = labelled synthetic presentation data only.
- Owner reviews, tests, commits and pushes; Cursor may suggest commit messages only.

Startup commands will be documented when Phase 01 lands (`docker compose up --build`, health via `http://127.0.0.1:5173/api/v1/health/ready`).
