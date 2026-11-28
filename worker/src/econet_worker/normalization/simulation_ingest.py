from __future__ import annotations

from datetime import UTC, datetime
from typing import Any

from pymongo.database import Database

from econet_worker.db.repos.observations import QuarantineRepository
from econet_worker.log_util import log
from econet_worker.validation.outcomes import IngestOutcome, QuarantineReason
from econet_worker.validation.simulation_schemas import (
    HourlyTemplateCandidate,
    NeighborEffectCandidate,
    PresetCandidate,
    SimulationCandidate,
    SimulationProfileCandidate,
)

AI_SOURCE_PREFIX = "simulation-gemini"


def _quarantine(
    db: Database,
    *,
    candidate: dict[str, Any],
    reason: QuarantineReason,
    detail: str,
) -> str:
    qid = QuarantineRepository(db).insert_returning_id(
        {
            "candidate_kind": "simulation",
            "reason": reason.value,
            "detail": detail,
            "candidate": candidate,
            "dataset_scope": candidate.get("dataset_scope", "DEMO"),
        },
    )
    return qid


def ingest_simulation_candidate(db: Database, candidate: SimulationCandidate) -> IngestOutcome:
    """Validate and upsert a simulation-registry candidate (idempotent by scope+id).

    AI-originated candidates (``source_id`` starting with ``simulation-gemini``) are never
    published: the registry is served directly to the UI, and Gemini must not supply
    numerical coefficients (plan 01 §8.2). They are kept in quarantine for owner review
    and can only reach the registry via reviewed config + ``seed-simulation``.
    """
    now = datetime.now(UTC)
    if candidate.source_id.startswith(AI_SOURCE_PREFIX):
        detail = "AI-proposed simulation values require owner review; not published"
        _quarantine(
            db,
            candidate=candidate.model_dump(mode="json"),
            reason=QuarantineReason.SEMANTIC,
            detail=detail,
        )
        log("info", "simulation AI proposal held for review", kind=type(candidate).__name__)
        return IngestOutcome.QUARANTINED
    try:
        if isinstance(candidate, SimulationProfileCandidate):
            if candidate.dataset_scope != "DEMO":
                raise ValueError("simulation profiles currently DEMO-only")
            doc = {
                "id": candidate.sector_id,
                "dataset_scope": candidate.dataset_scope,
                "code": candidate.code,
                "category": candidate.category,
                "category_label": candidate.category_label,
                "short_name": candidate.short_name,
                "full_name": candidate.full_name,
                "catalog_desc": candidate.catalog_desc,
                "connected_labels": candidate.connected_labels,
                "icon_svg": candidate.icon_svg,
                "subtitle": candidate.subtitle,
                "base": candidate.base.model_dump(),
                "monthly_weights": candidate.monthly_weights,
                "sync_labels": candidate.sync_labels,
                "default_params": candidate.default_params.model_dump(),
                "default_focus": candidate.default_focus,
                "identity_hash": candidate.identity_hash(),
                "source_id": candidate.source_id,
                "evidence_excerpt": candidate.evidence_excerpt,
                "updated_at": now,
            }
            db["simulation_sector_profiles"].replace_one(
                {"dataset_scope": candidate.dataset_scope, "id": candidate.sector_id},
                doc,
                upsert=True,
            )
            return IngestOutcome.VALIDATED

        if isinstance(candidate, NeighborEffectCandidate):
            if candidate.dataset_scope != "DEMO":
                raise ValueError("neighbor effects currently DEMO-only")
            # Reject inventing national hourly meters is elsewhere; here reject empty evidence when from AI
            if candidate.source_id.startswith("simulation-gemini") and not (
                candidate.evidence_excerpt or (candidate.evidence_locator and candidate.evidence_locator.excerpt)
            ):
                raise ValueError("Gemini neighbor candidate requires evidence_excerpt")
            doc_id = candidate.doc_id()
            doc = {
                "id": doc_id,
                "dataset_scope": candidate.dataset_scope,
                "sector_id": candidate.sector_id,
                "neighbor_id": candidate.neighbor_id,
                "code": candidate.code,
                "title": candidate.title,
                "scope": candidate.scope,
                "spill": candidate.spill.model_dump(),
                "benefit": candidate.benefit.model_dump(),
                "good_footer": candidate.good_footer,
                "bad_footer": candidate.bad_footer,
                "formula": candidate.formula,
                "identity_hash": candidate.identity_hash(),
                "source_id": candidate.source_id,
                "evidence_excerpt": candidate.evidence_excerpt,
                "updated_at": now,
            }
            db["simulation_neighbor_effects"].replace_one(
                {"dataset_scope": candidate.dataset_scope, "id": doc_id},
                doc,
                upsert=True,
            )
            # Optional relationships alignment: upsert soft presentation link metadata (MVP: skip edges)
            return IngestOutcome.VALIDATED

        if isinstance(candidate, PresetCandidate):
            if candidate.dataset_scope != "DEMO":
                raise ValueError("presets currently DEMO-only")
            doc = {
                "id": candidate.id,
                "dataset_scope": candidate.dataset_scope,
                "sector_id": candidate.sector_id,
                "badge": candidate.badge,
                "status_type": candidate.status_type,
                "title": candidate.title,
                "summary": candidate.summary,
                "params": candidate.params.model_dump(),
                "tags": candidate.tags,
                "identity_hash": candidate.identity_hash(),
                "source_id": candidate.source_id,
                "evidence_excerpt": candidate.evidence_excerpt,
                "updated_at": now,
            }
            db["simulation_presets"].replace_one(
                {"dataset_scope": candidate.dataset_scope, "id": candidate.id},
                doc,
                upsert=True,
            )
            return IngestOutcome.VALIDATED

        if isinstance(candidate, HourlyTemplateCandidate):
            if candidate.kind != "presentation_template":
                raise ValueError("only presentation_template hourly shapes are allowed")
            if candidate.dataset_scope != "DEMO":
                raise ValueError("hourly templates currently DEMO-only")
            doc = {
                "id": f"hourly_{candidate.sector_id}",
                "dataset_scope": candidate.dataset_scope,
                "sector_id": candidate.sector_id,
                "kind": candidate.kind,
                "min_load": candidate.min_load,
                "hours": candidate.hours,
                "identity_hash": candidate.identity_hash(),
                "source_id": candidate.source_id,
                "evidence_excerpt": candidate.evidence_excerpt,
                "updated_at": now,
            }
            db["simulation_hourly_templates"].replace_one(
                {"dataset_scope": candidate.dataset_scope, "sector_id": candidate.sector_id},
                doc,
                upsert=True,
            )
            return IngestOutcome.VALIDATED

        msg = f"unsupported simulation candidate type {type(candidate)!r}"
        raise TypeError(msg)
    except Exception as exc:  # noqa: BLE001 — quarantine path
        detail = str(exc)
        _quarantine(
            db,
            candidate=candidate.model_dump(mode="json"),
            reason=QuarantineReason.SEMANTIC,
            detail=detail,
        )
        log("warn", "simulation candidate quarantined", detail=detail)
        return IngestOutcome.QUARANTINED
