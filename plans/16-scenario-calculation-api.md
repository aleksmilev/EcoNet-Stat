# Phase 16 — Scenario Calculation API

## Status
COMPLETED

## Objective
`POST /scenarios/evaluate` and `GET /scenarios/templates` for DEMO manufacturing efficiency one-hop via expenditure identity.

## Delivered
- [`backend/src/repositories/scenarios.ts`](backend/src/repositories/scenarios.ts)
- Routes: `/api/v1/scenarios/evaluate`, `/api/v1/scenarios/templates`
- OpenAPI + Vitest golden math

## Verification
- 0% identity; −10% → −15000 EUR expenditure delta
- DEMO templates; LIVE empty with reason

## Final Status
COMPLETED