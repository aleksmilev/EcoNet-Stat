from __future__ import annotations

import json
from functools import lru_cache
from typing import Any

from econet_worker.registry.paths import config_dir
from econet_worker.validation.outcomes import QuarantineReason


class ValidationError(Exception):
    def __init__(self, reason: QuarantineReason, detail: str) -> None:
        self.reason = reason
        self.detail = detail
        super().__init__(detail)


@lru_cache(maxsize=1)
def _missing_reason_ids() -> frozenset[str]:
    path = config_dir() / "indicators" / "missing_reasons.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    return frozenset(r["id"] for r in data.get("missing_reasons", []))


@lru_cache(maxsize=1)
def _indicators_by_id() -> dict[str, dict[str, Any]]:
    path = config_dir() / "indicators" / "indicators.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    return {row["id"]: row for row in data.get("indicators", [])}


def validate_semantics(doc: dict[str, Any]) -> None:
    flags = list(doc.get("quality_flags") or [])
    if "ai_evidence_mismatch" in flags:
        msg = "AI evidence excerpt did not match source segment"
        raise ValidationError(QuarantineReason.SEMANTIC, msg)

    indicators = _indicators_by_id()
    indicator_id = doc["indicator_id"]
    if indicator_id not in indicators:
        msg = f"unknown indicator_id {indicator_id!r}"
        raise ValidationError(QuarantineReason.SEMANTIC, msg)

    meta = indicators[indicator_id]
    geo = doc["geo"]
    if geo not in meta.get("permitted_geos", []):
        msg = f"geo {geo!r} not permitted for {indicator_id}"
        raise ValidationError(QuarantineReason.SCOPE_MISMATCH, msg)

    frequency = doc["period"]["frequency"]
    if frequency not in meta.get("permitted_frequencies", []):
        msg = f"frequency {frequency!r} not permitted for {indicator_id}"
        raise ValidationError(QuarantineReason.SCOPE_MISMATCH, msg)

    expected_unit = meta.get("unit_id")
    if expected_unit and doc["unit"] != expected_unit:
        msg = f"unit {doc['unit']!r} does not match indicator unit {expected_unit!r}"
        raise ValidationError(QuarantineReason.UNKNOWN_UNIT, msg)

    value = doc.get("value")
    missing_reason = doc.get("missing_reason")
    allowed_missing = _missing_reason_ids()

    if value is None:
        if not missing_reason:
            msg = "missing value requires missing_reason"
            raise ValidationError(QuarantineReason.MISSING_REASON_REQUIRED, msg)
        if missing_reason not in allowed_missing:
            msg = f"invalid missing_reason {missing_reason!r}"
            raise ValidationError(QuarantineReason.INVALID, msg)
    elif missing_reason is not None:
        msg = "value present cannot set missing_reason"
        raise ValidationError(QuarantineReason.INVALID, msg)

    if value is not None:
        bounds = meta.get("value_bounds") or {}
        vmin = bounds.get("min")
        vmax = bounds.get("max")
        if vmin is not None and value < vmin:
            msg = f"value {value} below minimum {vmin}"
            raise ValidationError(QuarantineReason.NUMERIC, msg)
        if vmax is not None and value > vmax:
            msg = f"value {value} above maximum {vmax}"
            raise ValidationError(QuarantineReason.NUMERIC, msg)

    locator = doc.get("source_locator")
    if not locator or not locator.get("url"):
        msg = "published observation requires source_locator.url"
        raise ValidationError(QuarantineReason.MISSING_CONTEXT, msg)