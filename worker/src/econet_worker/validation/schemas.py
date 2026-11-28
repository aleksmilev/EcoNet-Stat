from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


class PeriodModel(BaseModel):
    start: str
    end_exclusive: str
    frequency: str


class OriginalValueModel(BaseModel):
    value_text: str | None = None
    unit: str | None = None


class SourceLocatorModel(BaseModel):
    url: str
    cell: str | None = None


class ObservationCandidate(BaseModel):
    dataset_scope: Literal["LIVE", "DEMO"]
    activity_id: str
    indicator_id: str
    geo: str
    period: PeriodModel
    dimensions: dict[str, Any] = Field(default_factory=dict)
    value: float | None = None
    unit: str
    original: OriginalValueModel = Field(default_factory=OriginalValueModel)
    value_type: Literal["reported", "imputed", "missing"] = "reported"
    missing_reason: str | None = None
    quality_flags: list[str] = Field(default_factory=list)
    source_id: str
    dataset_id: str
    source_document_id: str
    source_locator: SourceLocatorModel | None = None
    retrieved_at: str
    number_locale: Literal["bg", "en"] = "en"

    @field_validator("dimensions", mode="before")
    @classmethod
    def _dimensions_dict(cls, v: Any) -> dict[str, Any]:
        return dict(v) if v else {}

    def model_dump_for_ingest(self) -> dict[str, Any]:
        return self.model_dump(mode="json")