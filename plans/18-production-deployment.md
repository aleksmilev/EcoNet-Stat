# Phase 18 — Production Deployment and Hardening

## Status
COMPLETED (localhost) — **PARTIAL** overall; public production **DEFERRED**.

## Objective
Repeatable localhost operation, smoke verification, backup/restore notes, and clear deferral of public deploy per [`01-master-project-plan.md`](01-master-project-plan.md).

## Approach
Localhost-only hardening: no Nginx, no TLS, no public hosting. Compose keeps **only** `127.0.0.1:5173` published; MongoDB/backend/worker on `econet_internal`. React app via Vite dev proxy; `demo-v1.html` not served and not modified.

## Delivered
- [`scripts/smoke-local.sh`](scripts/smoke-local.sh) — health, worker, DEMO scenario API, Mongo not on host
- [`docs/local-ops-runbook.md`](docs/local-ops-runbook.md) — cold start, seeds, backup/restore, presentation notes
- [`README.md`](README.md) — Phase 18 section, full seed chain, E2E note
- [`.env.example`](.env.example) — localhost-only secret guidance

## Deferred (public production)
Nginx reverse proxy, HTTPS, DNS, production static frontend image, WAF/rate limits at edge, cloud secrets, monitoring/alerting stacks, dependency scanning in CI, formal load tests.

## Verification
```bash
./scripts/smoke-local.sh   # exit 0 (2026-11-28)
```
`demo-v1.html` untouched.

## Final Status
COMPLETED (localhost) — PARTIAL overall — DEFERRED (public production)