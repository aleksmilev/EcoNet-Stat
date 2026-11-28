from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

ProposalAction = Literal["CREATE", "UPDATE", "KEEP", "DEPRECATE", "INSUFFICIENT_DATA"]
AiVerdict = Literal["APPROVE", "REJECT", "INSUFFICIENT_EVIDENCE"]


class EndpointRef(BaseModel):
    entity_kind: Literal["presentation_sector", "supporting_sector", "economic_activity"]
    entity_id: str
    indicator_id: str


class RelationshipProposalResponse(BaseModel):
    action: ProposalAction
    ai_verdict: AiVerdict
    relationship_type: str | None = None
    source: EndpointRef | None = None
    target: EndpointRef | None = None
    model_template_id: str | None = None
    evidence_ids: list[str] = Field(default_factory=list)
    assumptions: list[str] = Field(default_factory=list)
    limitations: list[str] = Field(default_factory=list)
    rationale: str = ""
    proposed_coefficients: dict[str, float] | None = None