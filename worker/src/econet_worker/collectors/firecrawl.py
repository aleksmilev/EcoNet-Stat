from __future__ import annotations

import os
from typing import Any

from econet_worker.collectors.base import CollectionResult
from econet_worker.validation.schemas import ObservationCandidate


def _firecrawl_enabled() -> bool:
    raw = os.environ.get("FIRECRAWL_ENABLED", "false").strip().lower()
    if raw not in {"1", "true", "yes"}:
        return False
    if not os.environ.get("FIRECRAWL_BASE_URL", "").strip():
        return False
    try:
        max_req = int(os.environ.get("FIRECRAWL_MAX_REQUESTS_PER_DAY", "0"))
    except ValueError:
        return False
    return max_req > 0


def collect_source_config(source: dict[str, Any]) -> CollectionResult:
    if not _firecrawl_enabled():
        msg = "Firecrawl DISABLED (set FIRECRAWL_ENABLED, FIRECRAWL_BASE_URL, FIRECRAWL_MAX_REQUESTS_PER_DAY)"
        raise RuntimeError(msg)
    msg = "Firecrawl adapter not implemented in Phase 09; use html_table for unstructured HTML"
    raise RuntimeError(msg)


def parse_firecrawl(
    result: CollectionResult,
    source: dict[str, Any],
) -> list[ObservationCandidate]:
    if not _firecrawl_enabled():
        msg = "Firecrawl DISABLED"
        raise RuntimeError(msg)
    msg = "no Firecrawl parser"
    raise RuntimeError(msg)