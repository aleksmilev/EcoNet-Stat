from __future__ import annotations

import hashlib
import json
import uuid
from typing import Any

from pydantic import ValidationError
from pymongo.database import Database

from econet_worker.collectors.base import CollectionResult
from econet_worker.gemini.budget import assert_budget_available, record_ai_run
from econet_worker.gemini.client_c import get_simulation_client
from econet_worker.gemini.config import (
    PROMPT_VERSION,
    SCHEMA_VERSION,
    gemini_disabled_reason,
    gemini_enabled,
)
from econet_worker.gemini.evidence import evidence_excerpt_matches, injection_in_response
from econet_worker.log_util import log
from econet_worker.normalization.simulation_ingest import ingest_simulation_candidate
from econet_worker.validation.outcomes import IngestOutcome
from econet_worker.validation.simulation_schemas import (
    HourlyTemplateCandidate,
    MetricTripleModel,
    NeighborEffectCandidate,
    PresetCandidate,
    SectorParamsModel,
)


def _segment_from_result(result: CollectionResult) -> str:
    text = result.payload.get("text") or ""
    if text:
        return text[:12_000]
    html = result.payload.get("html") or ""
    return html[:12_000]


def propose_simulation_registry(
    db: Database,
    *,
    result: CollectionResult,
    source: dict[str, Any],
    dry_run: bool = False,
) -> dict[str, Any]:
    """Workflow C: Gemini proposals → simulation registry ingest (with quarantine)."""
    if not gemini_enabled():
        reason = gemini_disabled_reason() or "gemini disabled"
        raise RuntimeError(reason)

    assert_budget_available(db)
    segment = _segment_from_result(result)
    context_hash = hashlib.sha256(segment.encode()).hexdigest()
    run_id = str(uuid.uuid4())
    client = get_simulation_client()

    try:
        parsed = client.extract(segment=segment, source=source)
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
            workflow="simulation_c",
        )
        raise

    counts = {"validated": 0, "quarantined": 0, "skipped": 0}

    for prop in parsed.neighbor_effects:
        try:
            if injection_in_response(segment, prop.evidence_excerpt) or not evidence_excerpt_matches(
                segment,
                prop.evidence_excerpt,
            ):
                counts["quarantined"] += 1
                if not dry_run:
                    ingest_simulation_candidate(
                        db,
                        NeighborEffectCandidate(
                            sector_id=prop.sector_id,
                            neighbor_id=prop.neighbor_id,
                            code=prop.code,
                            title=prop.title,
                            scope=prop.scope,
                            spill=MetricTripleModel(**prop.spill),
                            benefit=MetricTripleModel(**prop.benefit),
                            good_footer=prop.good_footer,
                            bad_footer=prop.bad_footer,
                            formula=prop.formula,
                            source_id="simulation-gemini",
                            evidence_excerpt=None,
                        ),
                    )
                continue
            cand = NeighborEffectCandidate(
                sector_id=prop.sector_id,
                neighbor_id=prop.neighbor_id,
                code=prop.code,
                title=prop.title,
                scope=prop.scope,
                spill=MetricTripleModel(**prop.spill),
                benefit=MetricTripleModel(**prop.benefit),
                good_footer=prop.good_footer,
                bad_footer=prop.bad_footer,
                formula=prop.formula,
                source_id="simulation-gemini",
                evidence_excerpt=prop.evidence_excerpt,
            )
            if dry_run:
                counts["skipped"] += 1
                continue
            outcome = ingest_simulation_candidate(db, cand)
            if outcome == IngestOutcome.QUARANTINED:
                counts["quarantined"] += 1
            else:
                counts["validated"] += 1
        except (ValidationError, TypeError, ValueError) as exc:
            # Malformed AI output must not abort the run after budget was reserved.
            counts["quarantined"] += 1
            log("warn", "workflow C proposal rejected", detail=str(exc)[:200])

    for prop in parsed.presets:
        try:
            if injection_in_response(segment, prop.evidence_excerpt) or not evidence_excerpt_matches(
                segment,
                prop.evidence_excerpt,
            ):
                counts["quarantined"] += 1
                continue
            cand = PresetCandidate(
                id=prop.id,
                sector_id=prop.sector_id,
                badge=prop.badge,
                status_type=prop.status_type,
                title=prop.title,
                summary=prop.summary,
                params=SectorParamsModel(**prop.params),
                tags=prop.tags,
                source_id="simulation-gemini",
                evidence_excerpt=prop.evidence_excerpt,
            )
            if dry_run:
                counts["skipped"] += 1
                continue
            outcome = ingest_simulation_candidate(db, cand)
            if outcome == IngestOutcome.QUARANTINED:
                counts["quarantined"] += 1
            else:
                counts["validated"] += 1
        except (ValidationError, TypeError, ValueError) as exc:
            # Malformed AI output must not abort the run after budget was reserved.
            counts["quarantined"] += 1
            log("warn", "workflow C proposal rejected", detail=str(exc)[:200])

    for prop in parsed.hourly_templates:
        try:
            if prop.kind != "presentation_template":
                counts["quarantined"] += 1
                continue
            if injection_in_response(segment, prop.evidence_excerpt) or not evidence_excerpt_matches(
                segment,
                prop.evidence_excerpt,
            ):
                counts["quarantined"] += 1
                continue
            cand = HourlyTemplateCandidate(
                sector_id=prop.sector_id,
                kind="presentation_template",
                min_load=prop.min_load,
                hours=prop.hours,
                source_id="simulation-gemini",
                evidence_excerpt=prop.evidence_excerpt,
            )
            if dry_run:
                counts["skipped"] += 1
                continue
            outcome = ingest_simulation_candidate(db, cand)
            if outcome == IngestOutcome.QUARANTINED:
                counts["quarantined"] += 1
            else:
                counts["validated"] += 1
        except (ValidationError, TypeError, ValueError) as exc:
            # Malformed AI output must not abort the run after budget was reserved.
            counts["quarantined"] += 1
            log("warn", "workflow C proposal rejected", detail=str(exc)[:200])

    co2_proposals = [p.model_dump() for p in parsed.co2_intensities]

    from econet_worker.gemini.config import gemini_config

    record_ai_run(
        db,
        run_id=run_id,
        source_id=source["id"],
        model=str(gemini_config()["model"]),
        prompt_version=PROMPT_VERSION,
        schema_version=SCHEMA_VERSION,
        context_hash=context_hash,
        status="ok",
        observation_count=counts["validated"],
        workflow="simulation_c",
        detail=json.dumps({"counts": counts, "co2_proposals": len(co2_proposals)}),
    )
    log("info", "workflow C simulation complete", **counts, co2=len(co2_proposals))
    return {"counts": counts, "co2_intensities": co2_proposals, "abstentions": parsed.abstentions}
