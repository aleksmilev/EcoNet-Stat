from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime
from typing import Any

import httpx

from econet_worker.collectors.base import CollectionResult
from econet_worker.collectors.http_security import HttpSecurityError, fetch_json
from econet_worker.validation.schemas import (
    ObservationCandidate,
    OriginalValueModel,
    PeriodModel,
    SourceLocatorModel,
)

MVP_SLICE = {
    "freq": "S",
    "geo": "BG",
    "nrg_cons": "MWH20-499",
    "tax": "I_TAX",
    "currency": "EUR",
    "unit": "KWH",
    "siec": "E7000",
}


def collect_source_config(source: dict[str, Any]) -> CollectionResult:
    params = {**(source.get("params") or {})}
    params.update(
        {
            "nrg_cons": MVP_SLICE["nrg_cons"],
            "tax": MVP_SLICE["tax"],
            "currency": MVP_SLICE["currency"],
            "unit": MVP_SLICE["unit"],
            "siec": MVP_SLICE["siec"],
        },
    )
    try:
        payload, status_code, headers = fetch_json(
            source["url"],
            allowed_hosts=source["allowed_hosts"],
            params=params,
            timeout_seconds=float(source.get("timeout_seconds", 30)),
            max_bytes=int(source.get("max_bytes", 5_242_880)),
        )
    except (HttpSecurityError, httpx.HTTPError) as exc:
        msg = f"fetch failed: {exc}"
        raise RuntimeError(msg) from exc

    raw = json.dumps(payload, sort_keys=True, separators=(",", ":")).encode()
    content_hash = hashlib.sha256(raw).hexdigest()
    return CollectionResult(
        source_id=source["id"],
        url=source["url"],
        status_code=status_code,
        content_hash=content_hash,
        payload=payload,
        retrieved_at=datetime.now(UTC),
        etag=headers.get("etag"),
        response_headers=headers,
    )


def _dim_index(payload: dict[str, Any], dim_name: str, code: str) -> int:
    dim = payload["dimension"][dim_name]["category"]["index"]
    if code not in dim:
        msg = f"{dim_name}={code!r} not in dataset"
        raise ValueError(msg)
    return int(dim[code])


def _linear_index(dimension_ids: list[str], sizes: list[int], coords: dict[str, int]) -> int:
    position = 0
    multiplier = 1
    for idx in reversed(range(len(dimension_ids))):
        name = dimension_ids[idx]
        position += coords[name] * multiplier
        multiplier *= sizes[idx]
    return position


def _semi_annual_period(time_code: str) -> PeriodModel:
    if "-S1" in time_code:
        year = int(time_code.split("-")[0])
        return PeriodModel(
            start=f"{year}-01-01",
            end_exclusive=f"{year}-07-01",
            frequency="semi_annual",
        )
    if "-S2" in time_code:
        year = int(time_code.split("-")[0])
        return PeriodModel(
            start=f"{year}-07-01",
            end_exclusive=f"{year + 1}-01-01",
            frequency="semi_annual",
        )
    msg = f"unsupported time code {time_code!r}"
    raise ValueError(msg)


def _resolve_coords(payload: dict[str, Any], dimension_ids: list[str]) -> tuple[dict[str, int], str]:
    time_codes = payload["dimension"]["time"]["category"]["index"]
    latest_time = max(time_codes.keys())
    coords: dict[str, int] = {}
    for name in dimension_ids:
        if name == "time":
            coords["time"] = int(time_codes[latest_time])
        elif name in MVP_SLICE:
            coords[name] = _dim_index(payload, name, MVP_SLICE[name])
        else:
            msg = f"no slice rule for dimension {name!r}"
            raise ValueError(msg)
    return coords, latest_time


def parse_electricity_price(
    result: CollectionResult,
    source: dict[str, Any],
) -> list[ObservationCandidate]:
    mapping = source["indicator_mappings"][0]
    payload = result.payload
    dimension_ids: list[str] = payload["id"]
    sizes = payload["size"]
    coords, latest_time = _resolve_coords(payload, dimension_ids)

    flat = _linear_index(dimension_ids, sizes, coords)
    values = payload.get("value") or {}
    status_map = payload.get("status") or {}
    key = str(flat)
    if key not in values:
        if status_map.get(key) in {"m", "u", "z"}:
            return []
        msg = f"no value at index {flat}"
        raise ValueError(msg)

    raw_value = float(values[key])
    retrieved = result.retrieved_at.isoformat().replace("+00:00", "Z")
    period = _semi_annual_period(latest_time)
    cell = f"{MVP_SLICE['nrg_cons']}/{MVP_SLICE['tax']}/{MVP_SLICE['currency']}/{latest_time}"

    return [
        ObservationCandidate(
            dataset_scope="LIVE",
            activity_id="nace_rev2_C",
            indicator_id=mapping["indicator_id"],
            geo=MVP_SLICE["geo"],
            period=period,
            dimensions={
                "nrg_cons": MVP_SLICE["nrg_cons"],
                "tax": MVP_SLICE["tax"],
                "currency": MVP_SLICE["currency"],
            },
            value=None,
            unit=mapping["target_unit_id"],
            original=OriginalValueModel(value_text=str(raw_value), unit="EUR/kWh"),
            source_id=source["id"],
            dataset_id=mapping["dataset_id"],
            source_document_id=f"{source['id']}:{result.content_hash[:16]}",
            source_locator=SourceLocatorModel(url=result.url, cell=cell),
            retrieved_at=retrieved,
            number_locale="en",
        ),
    ]


def parse_nrg_pc_205(
    result: CollectionResult,
    source: dict[str, Any],
) -> list[ObservationCandidate]:
    if source.get("adapter") != "eurostat_jsonstat":
        msg = "unsupported adapter"
        raise ValueError(msg)
    return parse_electricity_price(result, source)