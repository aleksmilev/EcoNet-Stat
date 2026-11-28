from __future__ import annotations

from typing import Any

from econet_worker.gemini.evidence import injection_in_response
from econet_worker.gemini.schema_b import RelationshipProposalResponse


class ProposalValidationError(ValueError):
    pass


def validate_proposal(response: RelationshipProposalResponse, *, allowed_ids: set[str]) -> list[str]:
    """Return rejection reasons; empty list means OK."""
    reasons: list[str] = []
    if response.proposed_coefficients:
        reasons.append("free_coefficients_rejected")

    blob = response.rationale
    for ev in response.assumptions + response.limitations:
        blob += " " + ev
    if injection_in_response("", blob):
        reasons.append("injection_pattern")

    for eid in response.evidence_ids:
        if eid not in allowed_ids:
            reasons.append(f"unknown_evidence_id:{eid}")

    if response.action != "INSUFFICIENT_DATA":
        for endpoint in (response.source, response.target):
            if endpoint is None:
                continue
            key = f"{endpoint.entity_kind}:{endpoint.entity_id}:{endpoint.indicator_id}"
            if key not in allowed_ids and endpoint.entity_id not in allowed_ids:
                reasons.append(f"unknown_endpoint:{key}")

    if response.ai_verdict == "APPROVE" and response.action in {"CREATE", "UPDATE"}:
        if response.proposed_coefficients:
            reasons.append("approve_with_coefficients_rejected")

    return reasons