# Phase 14 — Gemini Relationship Intelligence

## Status
COMPLETED

## Objective
Workflow B (Approach B): LIVE-only context builder, mock relationship client, structured proposal + `ai_verdict`, deterministic gates, `model_proposals` + `ai_runs` (`workflow: relationship_b`), context-hash dedup.

## Delivered
- `gemini/schema_b.py`, `context_b.py`, `client_b.py`, `validate_b.py`, `workflow_b.py`
- Migration `006_model_proposals`
- CLI `propose-relationship --relationship-id --scope` (DEMO refused)
- Tests: `test_gemini_relationship.py` + fixtures
- Config: `GEMINI_RELATIONSHIP_MODEL`, B prompt/schema versions; budget `workflow` field

## Verification
- 6 pytest cases pass in worker container
- CLI: DEMO scope exit 1; LIVE missing relationship errors clearly
- No public activation; `demo-v1.html` untouched

## Final Status
COMPLETED