from __future__ import annotations

import re
from typing import Any

from econet_worker.gemini.schema import ExtractedObservation

# How far back (in characters of the source segment) to look for the row's period label.
PERIOD_CONTEXT_CHARS = 200
# Period-like labels: 2024, 2024-S1, 2024-H2, 2024-Q3, 2024-05.
_PERIOD_TOKEN = re.compile(r"(?<![\d.,])\d{4}(?:-(?:S[12]|H[12]|Q[1-4]|\d{2}))?(?![\d])", re.IGNORECASE)


def _squash_ws(text: str) -> str:
    return re.sub(r"\s+", " ", text).strip()


def _alnum(text: str) -> str:
    return re.sub(r"[^0-9a-z]", "", text.lower())


def _number_token_positions(haystack: str, number_text: str) -> list[int]:
    """Positions where ``number_text`` occurs as a standalone number (not part of a longer one)."""
    pattern = re.compile(r"(?<![\d.,])" + re.escape(number_text) + r"(?![\d]|[.,]\d)")
    return [m.start() for m in pattern.finditer(haystack)]


def evidence_excerpt_matches(segment: str, excerpt: str) -> bool:
    """Exact (whitespace-normalised) presence of the excerpt in the source segment."""
    if not excerpt or not segment:
        return False
    return _squash_ws(excerpt) in _squash_ws(segment)


def verify_extraction(
    segment: str,
    obs: ExtractedObservation,
    *,
    mapping: dict[str, Any],
    expected_geo: str,
) -> str | None:
    """Deterministically check that an AI-extracted value is supported by the source.

    Returns ``None`` when the observation is supported, otherwise a short failure reason.
    Schema-valid AI output is not evidence (plan 01 §8.1): the number, period, unit and
    entity must each be independently demonstrable from the fetched segment.
    """
    if obs.indicator_id != mapping.get("indicator_id"):
        return "indicator_not_in_source_mapping"
    expected_activity = mapping.get("activity_id")
    if expected_activity and obs.activity_id != expected_activity:
        return "activity_not_in_source_mapping"
    if obs.geo != expected_geo:
        return "geo_mismatch"

    if not evidence_excerpt_matches(segment, obs.evidence_excerpt):
        return "excerpt_not_in_source"

    if obs.original_value_text is None:
        # A declared missing value carries no number to verify.
        return None

    value_text = obs.original_value_text.strip()
    excerpt = _squash_ws(obs.evidence_excerpt)
    if not _number_token_positions(excerpt, value_text):
        return "value_not_in_excerpt"

    seg = _squash_ws(segment)
    period = obs.reference_period.strip()
    if not period:
        return "period_missing"
    # The period must be stated in the excerpt itself, or be the nearest period label
    # preceding the value (same table row). A wider window would also match the
    # neighbouring row's period, so anything else fails closed into quarantine.
    period_ok = period.lower() in excerpt.lower()
    if not period_ok:
        for pos in _number_token_positions(seg, value_text):
            before = seg[max(0, pos - PERIOD_CONTEXT_CHARS) : pos]
            labels = _PERIOD_TOKEN.findall(before)
            if labels and labels[-1].lower() == period.lower():
                period_ok = True
                break
    if not period_ok:
        return "period_not_near_value"

    if not obs.original_unit:
        return "unit_missing"
    if _alnum(obs.original_unit) not in _alnum(segment):
        return "unit_not_in_source"

    return None


def injection_in_response(segment: str, text: str) -> bool:
    """Reject obvious injection attempts echoed in model output fields."""
    lowered = text.lower()
    return "ignore previous" in lowered or "system:" in lowered
