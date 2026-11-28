from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Any

from pymongo.database import Database

from econet_worker.db.identity import identity_hash_from_observation
from econet_worker.db.repos.observations import ObservationRepository, QuarantineRepository
from econet_worker.normalization.parse_number import ParseNumberError, parse_numeric_text
from econet_worker.normalization.units import (
    UnitConversionError,
    convert_value,
    load_unit_registry,
    resolve_unit_id,
)
from econet_worker.validation.outcomes import IngestOutcome, QuarantineReason
from econet_worker.validation.rules import ValidationError, validate_semantics
from econet_worker.validation.schemas import ObservationCandidate

NORMALIZATION_VERSION = "1"
HISTORICAL_CHANGE_RATIO = 0.5


@dataclass
class IngestResult:
    outcome: IngestOutcome
    observation: dict[str, Any] | None = None
    quarantine_id: str | None = None
    detail: str | None = None


def substantive_fields(doc: dict[str, Any]) -> dict[str, Any]:
    original = doc.get("original") or {}
    return {
        "value": doc.get("value"),
        "unit": doc.get("unit"),
        "missing_reason": doc.get("missing_reason"),
        "original_value_text": original.get("value_text"),
        "original_unit": original.get("unit"),
        "dimensions": {k: doc["dimensions"][k] for k in sorted(doc.get("dimensions") or {})},
        "value_type": doc.get("value_type"),
        "quality_flags": sorted(doc.get("quality_flags") or []),
    }


def is_substantively_unchanged(current: dict[str, Any], candidate_doc: dict[str, Any]) -> bool:
    return substantive_fields(current) == substantive_fields(candidate_doc)


def normalize_candidate(candidate: ObservationCandidate) -> dict[str, Any]:
    _, known_units = load_unit_registry()
    doc = candidate.model_dump_for_ingest()
    doc["publication_status"] = "published"
    doc["normalization_version"] = NORMALIZATION_VERSION
    doc.setdefault("quality_flags", list(doc.get("quality_flags") or []))

    value = doc.get("value")
    original = doc.get("original") or {}
    value_text = original.get("value_text")
    original_unit_raw = original.get("unit")

    if value is None and value_text and doc.get("missing_reason") is None:
        parsed = parse_numeric_text(value_text, candidate.number_locale)
        if original_unit_raw:
            from_unit = resolve_unit_id(original_unit_raw, known_units)
            target_unit = doc["unit"]
            parsed = convert_value(parsed, from_unit, target_unit)
            doc["original"] = {"value_text": value_text, "unit": original_unit_raw}
        doc["value"] = parsed
    elif value is not None and original_unit_raw and original_unit_raw != doc["unit"]:
        from_unit = resolve_unit_id(original_unit_raw, known_units)
        doc["value"] = convert_value(float(value), from_unit, doc["unit"])
        if value_text:
            doc["original"] = {"value_text": value_text, "unit": original_unit_raw}
    elif value is not None and value_text and original_unit_raw is None:
        doc["original"] = {"value_text": value_text, "unit": doc["unit"]}

    if doc.get("value") is None and doc.get("missing_reason") is None and value_text:
        msg = "parsed value missing without missing_reason"
        raise ValidationError(QuarantineReason.MISSING_REASON_REQUIRED, msg)

    return doc


def _historical_warning(current: dict[str, Any], new_doc: dict[str, Any]) -> list[str]:
    flags = list(new_doc.get("quality_flags") or [])
    old_val = current.get("value")
    new_val = new_doc.get("value")
    if old_val is None or new_val is None or old_val == 0:
        return flags
    ratio = abs(new_val - old_val) / abs(old_val)
    if ratio >= HISTORICAL_CHANGE_RATIO and "HISTORICAL_ANOMALY" not in flags:
        flags.append("HISTORICAL_ANOMALY")
    return flags


def _quarantine(
    db: Database,
    candidate: ObservationCandidate,
    reason: QuarantineReason,
    detail: str,
) -> IngestResult:
    repo = QuarantineRepository(db)
    snapshot = candidate.model_dump_for_ingest()
    try:
        identity = identity_hash_from_observation(snapshot)
    except (KeyError, TypeError):
        identity = None
    doc = {
        "dataset_scope": candidate.dataset_scope,
        "candidate_identity_hash": identity,
        "reason": str(reason),
        "detail": detail,
        "publication_status": "quarantined",
        "candidate_snapshot": snapshot,
        "rejected_at": datetime.now(UTC),
    }
    inserted_id = repo.insert_returning_id(doc)
    return IngestResult(
        outcome=IngestOutcome.QUARANTINED,
        quarantine_id=inserted_id,
        detail=detail,
    )


def ingest_candidate(db: Database, candidate: ObservationCandidate) -> IngestResult:
    try:
        doc = normalize_candidate(candidate)
        validate_semantics(doc)
    except (ParseNumberError, UnitConversionError, ValidationError) as exc:
        reason = exc.reason if hasattr(exc, "reason") else QuarantineReason.INVALID
        return _quarantine(db, candidate, reason, str(exc))

    identity = identity_hash_from_observation(doc)
    obs_repo = ObservationRepository(db)
    current = obs_repo.get_current(doc["dataset_scope"], identity)

    if current and is_substantively_unchanged(current, doc):
        return IngestResult(outcome=IngestOutcome.UNCHANGED, observation=current, detail="no substantive change")

    if current:
        doc["quality_flags"] = _historical_warning(current, doc)

    outcome = (
        IngestOutcome.VALIDATED_WITH_WARNING
        if doc.get("quality_flags")
        else IngestOutcome.VALIDATED
    )
    try:
        published = obs_repo.publish_revision(doc)
    except ValueError as exc:
        return _quarantine(db, candidate, QuarantineReason.INVALID, str(exc))

    return IngestResult(outcome=outcome, observation=published)