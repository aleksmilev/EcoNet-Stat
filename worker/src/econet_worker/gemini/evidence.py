from __future__ import annotations


def evidence_excerpt_matches(segment: str, excerpt: str) -> bool:
    if not excerpt or not segment:
        return False
    return excerpt in segment


def injection_in_response(segment: str, text: str) -> bool:
    """Reject obvious injection attempts in model output fields."""
    lowered = text.lower()
    if "ignore previous" in lowered or "system:" in lowered:
        return True
    if len(text) > 500 and text not in segment:
        return False
    return False