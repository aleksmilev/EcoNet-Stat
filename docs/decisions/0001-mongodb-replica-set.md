# ADR 0001: Single-node MongoDB replica set for local development

## Status
Accepted (Phase 01)

## Context
Phase 03+ requires atomic multi-document updates for observation revisions and current-pointer promotion. MongoDB transactions need a replica set, even on a single host.

## Decision
Run `mongo:9.0.8` as replica set `rs0` with one member (`mongodb:27017`). Do not publish MongoDB to the host. Bootstrap via `mongodb-init` (idempotent `rs.initiate` + app users).

## Consequences
- Slightly longer first startup while PRIMARY is elected.
- Application connection strings include `replicaSet=rs0`.
- If init fails, restart `mongodb-init` after `mongodb` is healthy (`docker compose run --rm mongodb-init` pattern: use `docker compose up mongodb-init`).

## Alternatives considered
- Standalone MongoDB without transactions — rejected; conflicts with master plan and Phase 03 design.