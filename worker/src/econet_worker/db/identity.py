from __future__ import annotations

import hashlib
import json
from typing import Any


def canonical_identity_parts(
    *,
    dataset_scope: str,
    source_id: str,
    dataset_id: str,
    activity_id: str,
    geo: str,
    indicator_id: str,
    frequency: str,
    period_start: str,
    period_end_exclusive: str,
    dimensions: dict[str, Any] | None,
) -> dict[str, Any]:
    dims = dimensions or {}
    sorted_dims = {k: dims[k] for k in sorted(dims)}
    return {
        "dataset_scope": dataset_scope,
        "source_id": source_id,
        "dataset_id": dataset_id,
        "activity_id": activity_id,
        "geo": geo,
        "indicator_id": indicator_id,
        "frequency": frequency,
        "period_start": period_start,
        "period_end_exclusive": period_end_exclusive,
        "dimensions": sorted_dims,
    }


def compute_identity_hash(parts: dict[str, Any]) -> str:
    payload = json.dumps(parts, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()


def identity_hash_from_observation(doc: dict[str, Any]) -> str:
    period = doc["period"]
    return compute_identity_hash(
        canonical_identity_parts(
            dataset_scope=doc["dataset_scope"],
            source_id=doc["source_id"],
            dataset_id=doc["dataset_id"],
            activity_id=doc["activity_id"],
            geo=doc["geo"],
            indicator_id=doc["indicator_id"],
            frequency=period["frequency"],
            period_start=period["start"],
            period_end_exclusive=period["end_exclusive"],
            dimensions=doc.get("dimensions"),
        ),
    )