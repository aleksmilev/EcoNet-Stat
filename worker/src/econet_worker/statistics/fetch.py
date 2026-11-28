from __future__ import annotations

from typing import Any

from pymongo.database import Database

from econet_worker.statistics.series_ref import SeriesRef


def fetch_series_observations(
    db: Database,
    *,
    dataset_scope: str,
    geo: str,
    series: SeriesRef,
    limit: int = 200,
) -> list[dict[str, Any]]:
    filt: dict[str, Any] = {
        "dataset_scope": dataset_scope,
        "geo": geo,
        "activity_id": series.activity_id(),
        "indicator_id": series.indicator_id,
        "is_current": True,
        "publication_status": "published",
    }
    return list(
        db["observations"]
        .find(filt, {"_id": 0})
        .sort("period.start", 1)
        .limit(limit),
    )