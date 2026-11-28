from __future__ import annotations

import math
from dataclasses import dataclass
from typing import Any, Literal

MIN_CORRELATION_N = 5

AnalysisStatus = Literal["OK", "INSUFFICIENT_DATA", "INCOMPATIBLE"]


@dataclass
class AlignedPair:
    period_key: tuple[str, str, str]
    value_a: float
    value_b: float
    hash_a: str
    hash_b: str


@dataclass
class AlignmentResult:
    status: AnalysisStatus
    reasons: list[str]
    frequency: str | None
    unit_a: str | None
    unit_b: str | None
    pairs: list[AlignedPair]

    @property
    def aligned_n(self) -> int:
        return len(self.pairs)


def _period_key(obs: dict[str, Any]) -> tuple[str, str, str]:
    period = obs["period"]
    return (period["start"], period["end_exclusive"], period["frequency"])


def _finite_value(obs: dict[str, Any]) -> float | None:
    if obs.get("missing_reason"):
        return None
    val = obs.get("value")
    if val is None:
        return None
    try:
        f = float(val)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(f):  # NaN / ±inf are not usable sample values
        return None
    return f


def align_observation_series(
    series_a: list[dict[str, Any]],
    series_b: list[dict[str, Any]],
    *,
    min_n: int = MIN_CORRELATION_N,
) -> AlignmentResult:
    reasons: list[str] = []

    if not series_a or not series_b:
        reasons.append("empty_series")
        return AlignmentResult("INSUFFICIENT_DATA", reasons, None, None, None, [])

    freq_a = {obs["period"]["frequency"] for obs in series_a}
    freq_b = {obs["period"]["frequency"] for obs in series_b}
    if len(freq_a) != 1 or len(freq_b) != 1 or freq_a != freq_b:
        reasons.append("frequency_mismatch")
        return AlignmentResult("INCOMPATIBLE", reasons, None, None, None, [])

    frequency = next(iter(freq_a))

    units_a = {obs.get("unit") for obs in series_a if obs.get("unit")}
    units_b = {obs.get("unit") for obs in series_b if obs.get("unit")}
    unit_a = next(iter(units_a), None)
    unit_b = next(iter(units_b), None)
    if len(units_a) > 1 or len(units_b) > 1:
        reasons.append("inconsistent_unit_within_series")
        return AlignmentResult("INCOMPATIBLE", reasons, frequency, unit_a, unit_b, [])

    by_period_a: dict[tuple[str, str, str], dict[str, Any]] = {}
    for obs in series_a:
        key = _period_key(obs)
        val = _finite_value(obs)
        if val is not None:
            by_period_a[key] = obs

    by_period_b: dict[tuple[str, str, str], dict[str, Any]] = {}
    for obs in series_b:
        key = _period_key(obs)
        val = _finite_value(obs)
        if val is not None:
            by_period_b[key] = obs

    common = sorted(set(by_period_a) & set(by_period_b))
    pairs: list[AlignedPair] = []
    for key in common:
        oa, ob = by_period_a[key], by_period_b[key]
        va = _finite_value(oa)
        vb = _finite_value(ob)
        if va is None or vb is None:
            continue
        pairs.append(
            AlignedPair(
                period_key=key,
                value_a=va,
                value_b=vb,
                hash_a=oa["identity_hash"],
                hash_b=ob["identity_hash"],
            ),
        )

    if len(pairs) < min_n:
        reasons.append("n_too_small")
        return AlignmentResult("INSUFFICIENT_DATA", reasons, frequency, unit_a, unit_b, pairs)

    return AlignmentResult("OK", [], frequency, unit_a, unit_b, pairs)