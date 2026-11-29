from __future__ import annotations

import hashlib
import json
from typing import Any, Literal

from pydantic import BaseModel, Field, field_validator


class MetricTripleModel(BaseModel):
    energy: float
    cost: float
    co2: float


class SectorParamsModel(BaseModel):
    energyCut: float = Field(ge=0, le=50)
    costCut: float = Field(ge=0, le=50)
    co2Cut: float = Field(ge=0, le=50)
    sync: float = Field(ge=0, le=100)


class EvidenceLocatorModel(BaseModel):
    url: str | None = None
    excerpt: str | None = None
    cell: str | None = None


class SimulationProfileCandidate(BaseModel):
    dataset_scope: Literal["LIVE"] = "LIVE"
    sector_id: str
    code: str
    category: str
    category_label: str
    short_name: str
    full_name: str
    catalog_desc: str
    connected_labels: list[str] = Field(default_factory=list)
    icon_svg: str = ""
    subtitle: str = ""
    base: MetricTripleModel
    monthly_weights: list[float]
    sync_labels: dict[str, str]
    default_params: SectorParamsModel
    default_focus: str = "edge-1"
    source_id: str = "owner_cli"
    evidence_locator: EvidenceLocatorModel | None = None
    evidence_excerpt: str | None = None

    @field_validator("monthly_weights")
    @classmethod
    def _twelve_weights(cls, v: list[float]) -> list[float]:
        if len(v) != 12:
            msg = "monthly_weights must have length 12"
            raise ValueError(msg)
        return v

    def identity_hash(self) -> str:
        payload = {"kind": "simulation_profile", "scope": self.dataset_scope, "id": self.sector_id}
        return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


class LinkageModel(BaseModel):
    """Statistical basis of a sector link (see scripts/derive_sector_links.py)."""

    weight: float = Field(ge=0, le=1)
    basis: list[str] = Field(default_factory=list)
    summary_bg: str = ""
    reference_period: str | None = None
    source_ids: list[str] = Field(default_factory=list)


class NeighborEffectCandidate(BaseModel):
    dataset_scope: Literal["LIVE"] = "LIVE"
    sector_id: str
    neighbor_id: str
    rank: int = Field(default=1, ge=1)
    code: str
    title: str
    scope: str
    direction: Literal["upstream", "downstream", "physical"] | None = None
    linkage: LinkageModel | None = None
    spill: MetricTripleModel
    benefit: MetricTripleModel
    good_footer: str
    bad_footer: str
    formula: str
    source_id: str = "owner_cli"
    evidence_locator: EvidenceLocatorModel | None = None
    evidence_excerpt: str | None = None

    def doc_id(self) -> str:
        return f"{self.sector_id}_{self.neighbor_id}"

    def identity_hash(self) -> str:
        payload = {
            "kind": "simulation_neighbor",
            "scope": self.dataset_scope,
            "id": self.doc_id(),
        }
        return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


class PresetCandidate(BaseModel):
    dataset_scope: Literal["LIVE"] = "LIVE"
    id: str
    sector_id: str
    badge: str
    status_type: Literal["good", "danger"]
    title: str
    summary: str
    params: SectorParamsModel
    tags: list[str] = Field(default_factory=list)
    source_id: str = "owner_cli"
    evidence_locator: EvidenceLocatorModel | None = None
    evidence_excerpt: str | None = None

    def identity_hash(self) -> str:
        payload = {"kind": "simulation_preset", "scope": self.dataset_scope, "id": self.id}
        return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


class HourlyTemplateCandidate(BaseModel):
    """Typical 24-hour sector load profile (shape coefficients, not meter readings)."""

    dataset_scope: Literal["LIVE"] = "LIVE"
    sector_id: str
    kind: Literal["presentation_template"] = "presentation_template"
    min_load: float = 12
    hours: list[dict[str, Any]]
    source_id: str = "owner_cli"
    evidence_locator: EvidenceLocatorModel | None = None
    evidence_excerpt: str | None = None

    @field_validator("hours")
    @classmethod
    def _twenty_four(cls, v: list[dict[str, Any]]) -> list[dict[str, Any]]:
        if len(v) != 24:
            msg = "hours must have length 24"
            raise ValueError(msg)
        for row in v:
            for key in ("hour", "tariff", "intercept", "energy_delta", "sync_delta"):
                if key not in row:
                    msg = f"hourly row missing {key}"
                    raise ValueError(msg)
        return v

    def identity_hash(self) -> str:
        payload = {
            "kind": "simulation_hourly",
            "scope": self.dataset_scope,
            "sector_id": self.sector_id,
        }
        return hashlib.sha256(json.dumps(payload, sort_keys=True).encode()).hexdigest()


SimulationCandidate = (
    SimulationProfileCandidate
    | NeighborEffectCandidate
    | PresetCandidate
    | HourlyTemplateCandidate
)
