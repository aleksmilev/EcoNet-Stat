from __future__ import annotations

import uuid
from datetime import UTC, datetime
from typing import Any, Literal

from pymongo.database import Database

from econet_worker.gemini import client_b as client_b_mod
from econet_worker.gemini.budget import (
    ESTIMATED_USD_PER_REQUEST,
    assert_budget_available,
    record_ai_run,
)
from econet_worker.gemini.client_b import get_relationship_client
from econet_worker.gemini.config import (
    PROMPT_VERSION_B,
    SCHEMA_VERSION_B,
    gemini_relationship_disabled_reason,
    gemini_relationship_enabled,
    gemini_relationship_model,
)
from econet_worker.gemini.context_b import build_live_context, context_already_processed
from econet_worker.gemini.schema_b import RelationshipProposalResponse
from econet_worker.gemini.validate_b import validate_proposal
from econet_worker.log_util import log


def propose_relationship(
    db: Database,
    *,
    relationship_id: str,
    dataset_scope: Literal["LIVE", "DEMO"] = "LIVE",
) -> dict[str, Any]:
    if dataset_scope != "LIVE":
        msg = "Workflow B refuses DEMO context; use LIVE scope only"
        raise ValueError(msg)

    prior = db["model_proposals"].find_one({"relationship_id": relationship_id, "dataset_scope": "LIVE"})
    context, allowed_ids, context_hash = build_live_context(db, relationship_id)

    duplicate = context_already_processed(db, context_hash)
    if duplicate:
        log("info", "relationship B skipped", reason="unchanged_context", context_hash=context_hash[:16])
        out = dict(duplicate)
        out["skipped"] = True
        return out

    use_live = gemini_relationship_enabled()
    # Test overrides may run without live Gemini; production with Gemini off is dry-run.
    has_override = client_b_mod._override_client is not None
    if not use_live and not has_override:
        reason = gemini_relationship_disabled_reason() or "gemini_disabled"
        log("info", "relationship B dry-run; no LIVE proposal persisted", reason=reason)
        return {
            "proposal_id": None,
            "skipped": True,
            "dry_run": True,
            "reason": reason,
            "context_hash": context_hash,
        }

    if use_live:
        assert_budget_available(db)

    run_id = str(uuid.uuid4())
    model = gemini_relationship_model() if use_live else "mock-relationship"
    client = get_relationship_client()

    try:
        response = client.propose(context=context)
        status = "ok"
        detail = None
    except Exception as exc:
        record_ai_run(
            db,
            run_id=run_id,
            source_id=f"relationship:{relationship_id}",
            model=model,
            prompt_version=PROMPT_VERSION_B,
            schema_version=SCHEMA_VERSION_B,
            context_hash=context_hash,
            status="error",
            observation_count=0,
            detail=str(exc)[:200],
            workflow="relationship_b",
            estimated_cost_usd=0.0,
        )
        raise

    rejections = validate_proposal(response, allowed_ids=allowed_ids)
    proposal_status = "candidate" if not rejections else "rejected"
    if rejections:
        response = RelationshipProposalResponse(
            action="INSUFFICIENT_DATA",
            ai_verdict="REJECT",
            rationale=f"Deterministic rejection: {', '.join(rejections)}",
            limitations=response.limitations,
        )
        proposal_status = "rejected"

    proposal_id = str(uuid.uuid4())
    doc: dict[str, Any] = {
        "id": proposal_id,
        "dataset_scope": "LIVE",
        "relationship_id": relationship_id,
        "context_hash": context_hash,
        "status": proposal_status,
        "rejection_reasons": rejections,
        "proposal": response.model_dump(mode="json"),
        "ai_verdict": response.ai_verdict,
        "action": response.action,
        "prior_relationship_id": prior["id"] if prior else None,
        "limitations_en": "Proposals do not auto-activate public edges or scenarios.",
        "created_at": datetime.now(UTC),
    }
    db["model_proposals"].insert_one(doc)

    record_ai_run(
        db,
        run_id=run_id,
        source_id=f"relationship:{relationship_id}",
        model=model,
        prompt_version=PROMPT_VERSION_B,
        schema_version=SCHEMA_VERSION_B,
        context_hash=context_hash,
        status=status,
        observation_count=1,
        estimated_cost_usd=ESTIMATED_USD_PER_REQUEST if use_live else 0.0,
        detail=detail,
        workflow="relationship_b",
    )

    out = {
        "proposal_id": proposal_id,
        "relationship_id": relationship_id,
        "context_hash": context_hash,
        "status": proposal_status,
        "rejection_reasons": rejections,
        "action": response.action,
        "ai_verdict": response.ai_verdict,
        "skipped": False,
    }
    log("info", "relationship B complete", **{k: out[k] for k in ("proposal_id", "status", "action")})
    return out