# ADR 0002: Observation identity, revisions, and numeric storage

## Status
Accepted (Phase 03)

## Context
Observations must be versioned per `dataset_scope` with at most one `is_current` revision per identity. Scenario evaluation uses IEEE-754 doubles; accounting may need higher precision later.

## Decision

1. **Identity hash:** SHA-256 of canonical JSON with sorted keys for: `dataset_scope`, `source_id`, `dataset_id`, `activity_id`, `geo`, `indicator_id`, `frequency`, period `start`/`end_exclusive`, and sorted dimension key-values.
2. **Uniqueness:** Unique `(dataset_scope, identity_hash, revision)`; partial unique `(dataset_scope, identity_hash)` where `is_current: true`.
3. **Promotion:** Worker uses a multi-document transaction on replica set `rs0` to clear prior `is_current` and insert/set the new current revision.
4. **Numeric:** `value` as float (double); preserve `original.value_text` as string; use Decimal128 only when an accounting field is added in a later phase.
5. **Publication:** Backend read repos require `publication_status: "published"`. Quarantine is a separate collection, never queried by the backend.

## Consequences
Phase 07 mirrors the hash algorithm in TypeScript for query keys. Phase 04 Pydantic validation runs before publish.