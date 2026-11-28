from __future__ import annotations

import json
from functools import lru_cache

from econet_worker.registry.paths import config_dir
from econet_worker.validation.outcomes import QuarantineReason


class UnitConversionError(Exception):
    def __init__(self, reason: QuarantineReason, detail: str) -> None:
        self.reason = reason
        self.detail = detail
        super().__init__(detail)


@lru_cache(maxsize=1)
def conversion_map() -> dict[tuple[str, str], float]:
    path = config_dir() / "indicators" / "units.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    out: dict[tuple[str, str], float] = {}
    for row in data.get("conversions", []):
        key = (row["from_unit_id"], row["to_unit_id"])
        out[key] = float(row["factor"])
    return out


@lru_cache(maxsize=1)
def known_unit_ids() -> frozenset[str]:
    path = config_dir() / "indicators" / "units.json"
    data = json.loads(path.read_text(encoding="utf-8"))
    return frozenset(u["id"] for u in data.get("units", []))


def load_unit_registry() -> tuple[dict[tuple[str, str], float], frozenset[str]]:
    return conversion_map(), known_unit_ids()


def convert_value(value: float, from_unit_id: str, to_unit_id: str) -> float:
    conversions, known_units = load_unit_registry()
    if from_unit_id not in known_units or to_unit_id not in known_units:
        msg = f"unknown unit id: from={from_unit_id!r} to={to_unit_id!r}"
        raise UnitConversionError(QuarantineReason.UNKNOWN_UNIT, msg)
    if from_unit_id == to_unit_id:
        return value
    key = (from_unit_id, to_unit_id)
    if key not in conversions:
        msg = f"no registered conversion {from_unit_id} -> {to_unit_id}"
        raise UnitConversionError(QuarantineReason.UNKNOWN_UNIT, msg)
    return value * conversions[key]


def resolve_unit_id(symbol_or_id: str, known_units: frozenset[str]) -> str:
    if symbol_or_id in known_units:
        return symbol_or_id
    symbol_map = {
        "EUR/kWh": "EUR_per_kWh",
        "EUR/MWh": "EUR_per_MWh",
        "kWh": "kWh",
        "GWh": "GWh",
        "MWh": "MWh",
        "TJ": "TJ",
    }
    mapped = symbol_map.get(symbol_or_id)
    if mapped and mapped in known_units:
        return mapped
    msg = f"unregistered unit symbol or id: {symbol_or_id!r}"
    raise UnitConversionError(QuarantineReason.UNKNOWN_UNIT, msg)