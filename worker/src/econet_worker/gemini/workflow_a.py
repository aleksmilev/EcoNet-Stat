from __future__ import annotations

import hashlib
import uuid
from typing import Any

from pymongo.database import Database

from econet_worker.collectors.base import CollectionResult
from econet_worker.collectors.html_table import _period_from_code
from econet_worker.gemini.budget import assert_budget_available, record_ai_run
from econet_worker.gemini.client import get_extraction_client
from econet_worker.gemini.config import (
    PROMPT_VERSION,
    SCHEMA_VERSION,
    gemini_disabled_reason,
    gemini_enabled,
)
from econet_worker.gemini.evidence import injection_in_response, verify_extraction
from econet_worker.gemini.schema import ExtractedObservation
from econet_worker.log_util import log
from econet_worker.validation.schemas import (
    ObservationCandidate,
    OriginalValueModel,
    SourceLocatorModel,
)


def _segment_from_result(result: CollectionResult) -> str:
    text = result.payload.get("text") or ""
    if text:
        return text[:12_000]
    html = result.payload.get("html") or ""
    return html[:12_000]


def _locator_cell(loc: ExtractedObservation) -> str | None:
    el = loc.evidence_locator
    if not el:
        return None
    parts = [p for p in (el.row, el.column, el.segment_id) if p]
    return "/".join(parts) if parts else None


def _to_candidate(
    obs: ExtractedObservation,
    *,
    source: dict[str, Any],
    result: CollectionResult,
    scope: str,
    evidence_ok: bool,
    evidence_failure: str | None = None,
) -> ObservationCandidate:
    retrieved = result.retrieved_at.isoformat().replace("+00:00", "Z")
    mapping = source["indicator_mappings"][0]
    period = _period_from_code(obs.reference_period)
    flags: list[str] = list(obs.warnings)
    missing_reason = None
    value_type: str = "reported"
    original_text = obs.original_value_text
    original_unit = obs.original_unit
    if not evidence_ok:
        flags.append("ai_evidence_mismatch")
        if evidence_failure:
            flags.append(f"ai_evidence:{evidence_failure}")
        missing_reason = "INVALID"
        value_type = "missing"
        original_text = None
        original_unit = None
    elif obs.original_value_text is None:
        missing_reason = "NOT_REPORTED"
        value_type = "missing"

    return ObservationCandidate(
        dataset_scope=scope,  # type: ignore[arg-type]
        activity_id=obs.activity_id,
        indicator_id=obs.indicator_id,
        geo=obs.geo,
        period=period,
        dimensions=dict(obs.dimensions),
        value=None,
        unit=mapping.get("target_unit_id", "EUR_per_MWh"),
        original=OriginalValueModel(
            value_text=original_text,
            unit=original_unit,
        ),
        value_type=value_type,  # type: ignore[arg-type]
        missing_reason=missing_reason,
        quality_flags=flags,
        source_id=source["id"],
        dataset_id=mapping.get("dataset_id", source["id"]),
        source_document_id=f"{source['id']}:{result.content_hash[:16]}",
        source_locator=SourceLocatorModel(
            url=result.url,
            cell=_locator_cell(obs),
        ),
        retrieved_at=retrieved,
        number_locale="en",
    )


def extract_candidates(
    db: Database,
    source: dict[str, Any],
    result: CollectionResult,
) -> list[ObservationCandidate]:
    if not gemini_enabled():
        reason = gemini_disabled_reason()
        log("info", "Gemini DISABLED", reason=reason)
        msg = f"Gemini DISABLED: {reason}"
        raise RuntimeError(msg)

    assert_budget_available(db)
    segment = _segment_from_result(result)
    context_hash = hashlib.sha256(segment.encode("utf-8")).hexdigest()
    run_id = str(uuid.uuid4())

    client = get_extraction_client()
    try:
        response = client.extract(segment=segment, source=source)
        status = "ok"
        detail = None
    except Exception as exc:
        from econet_worker.gemini.config import gemini_config as gcfg

        record_ai_run(
            db,
            run_id=run_id,
            source_id=source["id"],
            model=str(gcfg()["model"]),
            prompt_version=PROMPT_VERSION,
            schema_version=SCHEMA_VERSION,
            context_hash=context_hash,
            status="error",
            observation_count=0,
            detail=str(exc)[:200],
        )
        raise

    scope = source.get("default_dataset_scope", "LIVE")
    candidates: list[ObservationCandidate] = []
    mapping = source["indicator_mappings"][0]
    expected_geo = source.get("geo", "BG")
    for obs in response.observations:
        failure: str | None
        if injection_in_response(segment, obs.evidence_excerpt) or (
            obs.original_value_text and injection_in_response(segment, obs.original_value_text)
        ):
            failure = "injection_suspected"
        else:
            failure = verify_extraction(segment, obs, mapping=mapping, expected_geo=expected_geo)
        candidates.append(
            _to_candidate(
                obs,
                source=source,
                result=result,
                scope=scope,
                evidence_ok=failure is None,
                evidence_failure=failure,
            ),
        )

    cfg_model = ""
    from econet_worker.gemini.config import gemini_config

    cfg_model = str(gemini_config()["model"])
    record_ai_run(
        db,
        run_id=run_id,
        source_id=source["id"],
        model=cfg_model,
        prompt_version=PROMPT_VERSION,
        schema_version=SCHEMA_VERSION,
        context_hash=context_hash,
        status=status,
        observation_count=len(candidates),
        detail=detail,
    )
    return candidates