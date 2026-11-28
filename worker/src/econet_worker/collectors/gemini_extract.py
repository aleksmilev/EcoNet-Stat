from __future__ import annotations

from typing import Any

from pymongo.database import Database

from econet_worker.collectors import html_table
from econet_worker.collectors.base import CollectionResult
from econet_worker.gemini import workflow_a
from econet_worker.validation.schemas import ObservationCandidate


def collect_source_config(source: dict[str, Any]) -> CollectionResult:
    return html_table.collect_source_config(source)


def parse_with_workflow_a(
    db: Database,
    result: CollectionResult,
    source: dict[str, Any],
) -> list[ObservationCandidate]:
    return workflow_a.extract_candidates(db, source, result)


def parse_html_with_gemini_fallback(
    db: Database,
    result: CollectionResult,
    source: dict[str, Any],
) -> list[ObservationCandidate]:
    candidates = html_table.parse_html_table(result, source)
    has_reported = any(c.value is not None and c.value_type == "reported" for c in candidates)
    if has_reported or not source.get("gemini_fallback"):
        return candidates
    return workflow_a.extract_candidates(db, source, result)