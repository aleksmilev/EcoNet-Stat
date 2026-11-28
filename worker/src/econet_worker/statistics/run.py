from __future__ import annotations

import hashlib
import json
from datetime import UTC, datetime
from typing import Any, Literal
from uuid import uuid4

from pymongo.database import Database

from econet_worker.statistics.align import align_observation_series
from econet_worker.statistics.association import Method, association_coefficient
from econet_worker.statistics.descriptive import descriptive_stats
from econet_worker.statistics.fetch import fetch_series_observations
from econet_worker.statistics.series_ref import SeriesRef

ENGINE_VERSION = "phase13-v1"
MethodDoc = Literal["descriptive", "pearson", "spearman"]


def _run_id(parts: dict[str, Any]) -> str:
    payload = json.dumps(parts, sort_keys=True, separators=(",", ":"))
    return hashlib.sha256(payload.encode("utf-8")).hexdigest()[:32]


def _series_doc(ref: SeriesRef) -> dict[str, str]:
    return {
        "entity_kind": ref.entity_kind,
        "entity_id": ref.entity_id,
        "indicator_id": ref.indicator_id,
    }


def analyze_association(
    db: Database,
    *,
    dataset_scope: Literal["LIVE", "DEMO"],
    geo: str,
    series_a: SeriesRef,
    series_b: SeriesRef,
    method: Method = "pearson",
    persist: bool = True,
) -> dict[str, Any]:
    obs_a = fetch_series_observations(db, dataset_scope=dataset_scope, geo=geo, series=series_a)
    obs_b = fetch_series_observations(db, dataset_scope=dataset_scope, geo=geo, series=series_b)

    alignment = align_observation_series(obs_a, obs_b)
    values_a = [p.value_a for p in alignment.pairs]
    values_b = [p.value_b for p in alignment.pairs]

    desc_a = descriptive_stats(values_a) if values_a else None
    desc_b = descriptive_stats(values_b) if values_b else None

    association: dict[str, Any] | None = None
    status = alignment.status
    reasons = list(alignment.reasons)

    if status == "OK":
        try:
            coef = association_coefficient(values_a, values_b, method=method)
            association = {
                "coefficient": coef,
                "p_value": None,
                "not_causal": True,
            }
        except ValueError:
            status = "INSUFFICIENT_DATA"
            reasons.append("undefined_correlation")

    method_doc: MethodDoc = method

    identity = {
        "dataset_scope": dataset_scope,
        "geo": geo,
        "method": method_doc,
        "series_a": _series_doc(series_a),
        "series_b": _series_doc(series_b),
        "engine_version": ENGINE_VERSION,
    }
    run_id = _run_id(identity)

    manifest = {
        "engine_version": ENGINE_VERSION,
        "identity_hashes_a": [p.hash_a for p in alignment.pairs],
        "identity_hashes_b": [p.hash_b for p in alignment.pairs],
        "computed_at": datetime.now(UTC).isoformat(),
    }

    doc: dict[str, Any] = {
        "id": run_id,
        "dataset_scope": dataset_scope,
        "geo": geo,
        "method": method_doc,
        "series_a": _series_doc(series_a),
        "series_b": _series_doc(series_b),
        "status": status,
        "reasons": reasons,
        "aligned_n": alignment.aligned_n,
        "frequency": alignment.frequency,
        "unit_a": alignment.unit_a,
        "unit_b": alignment.unit_b,
        "descriptive": {"series_a": desc_a, "series_b": desc_b},
        "association": association,
        "limitations_bg": "Корелацията не означава причинност и не активира сценарии.",
        "limitations_en": "Association is not causal and does not enable scenarios.",
        "manifest": manifest,
        "created_at": datetime.now(UTC),
    }

    if persist:
        db["analysis_runs"].replace_one(
            {"id": run_id, "dataset_scope": dataset_scope},
            doc,
            upsert=True,
        )
    else:
        doc.setdefault("ephemeral_id", uuid4().hex[:16])

    # JSON-serializable output
    out = dict(doc)
    if isinstance(out.get("created_at"), datetime):
        out["created_at"] = out["created_at"].isoformat()
    return out