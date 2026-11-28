from __future__ import annotations

from typing import Any

from pydantic import BaseModel, Field


class EvidenceLocatorModel(BaseModel):
    segment_id: str | None = None
    row: str | None = None
    column: str | None = None


class ExtractedObservation(BaseModel):
    indicator_id: str
    activity_id: str
    geo: str = "BG"
    reference_period: str
    original_value_text: str | None = None
    original_unit: str | None = None
    dimensions: dict[str, Any] = Field(default_factory=dict)
    evidence_locator: EvidenceLocatorModel | None = None
    evidence_excerpt: str
    warnings: list[str] = Field(default_factory=list)


class ExtractionResponse(BaseModel):
    observations: list[ExtractedObservation] = Field(default_factory=list)
    abstentions: list[str] = Field(default_factory=list)