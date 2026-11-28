from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field

WORKFLOW_C_PROMPT = """You extract EcoNet DEMO simulation registry proposals from the source text.
Return JSON matching the schema. Rules:
- Propose CO2 intensity factors (kg CO2 per MWh) only with evidence excerpts from the text.
- Propose neighbor spill/benefit ranges with evidence excerpts.
- Propose preset narratives with params energyCut/costCut/co2Cut/sync.
- Hourly shapes MUST use kind=presentation_template. Never invent official national hourly meters.
- Abstain when evidence is missing. Do not fabricate statistics.
"""


class Co2IntensityProposal(BaseModel):
    activity_id: str
    presentation_sector_id: str
    kg_co2_per_mwh: float
    evidence_excerpt: str
    warnings: list[str] = Field(default_factory=list)


class NeighborEffectProposal(BaseModel):
    sector_id: str
    neighbor_id: str
    code: str
    title: str
    scope: str
    spill: dict[str, float]
    benefit: dict[str, float]
    good_footer: str
    bad_footer: str
    formula: str
    evidence_excerpt: str
    warnings: list[str] = Field(default_factory=list)


class PresetNarrativeProposal(BaseModel):
    id: str
    sector_id: str
    badge: str
    status_type: Literal["good", "danger"]
    title: str
    summary: str
    params: dict[str, float]
    tags: list[str] = Field(default_factory=list)
    evidence_excerpt: str
    warnings: list[str] = Field(default_factory=list)


class HourlyTemplateProposal(BaseModel):
    """Must be labeled presentation_template — never official national meters."""

    sector_id: str
    kind: Literal["presentation_template"] = "presentation_template"
    min_load: float = 12
    hours: list[dict[str, Any]]
    evidence_excerpt: str
    warnings: list[str] = Field(default_factory=list)


class SimulationWorkflowCResponse(BaseModel):
    co2_intensities: list[Co2IntensityProposal] = Field(default_factory=list)
    neighbor_effects: list[NeighborEffectProposal] = Field(default_factory=list)
    presets: list[PresetNarrativeProposal] = Field(default_factory=list)
    hourly_templates: list[HourlyTemplateProposal] = Field(default_factory=list)
    abstentions: list[str] = Field(default_factory=list)
