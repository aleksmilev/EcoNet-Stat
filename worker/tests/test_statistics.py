from __future__ import annotations

import math

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_baseline import seed_baseline_observations
from econet_worker.statistics.align import align_observation_series
from econet_worker.statistics.association import association_coefficient
from econet_worker.statistics.run import analyze_association
from econet_worker.statistics.series_ref import SeriesRef


def _obs(activity: str, indicator: str, start: str, end: str, value: float, unit: str) -> dict:
    return {
        "period": {"start": start, "end_exclusive": end, "frequency": "semi_annual"},
        "value": value,
        "unit": unit,
        "identity_hash": f"{activity}:{indicator}:{start}",
    }


def test_pearson_perfect_linear() -> None:
    xs = [100.0, 110.0, 120.0, 130.0, 140.0]
    ys = [1000.0, 1100.0, 1200.0, 1300.0, 1400.0]
    coef = association_coefficient(xs, ys, method="pearson")
    assert math.isclose(coef, 1.0, abs_tol=1e-9)


def test_alignment_frequency_mismatch() -> None:
    a = [_obs("x", "i1", "2020-01-01", "2020-07-01", 1.0, "MWh")]
    b = [
        {
            "period": {"start": "2020-01-01", "end_exclusive": "2021-01-01", "frequency": "annual"},
            "value": 2.0,
            "unit": "MWh",
            "identity_hash": "b1",
        },
    ]
    out = align_observation_series(a, b)
    assert out.status == "INCOMPATIBLE"
    assert "frequency_mismatch" in out.reasons


def test_alignment_n_too_small() -> None:
    a = [_obs("x", "i1", "2020-01-01", "2020-07-01", 1.0, "MWh")]
    b = [_obs("y", "i2", "2020-01-01", "2020-07-01", 2.0, "MWh")]
    out = align_observation_series(a, b)
    assert out.status == "INSUFFICIENT_DATA"
    assert "n_too_small" in out.reasons


def test_analyze_after_baseline_seed(mongo_db) -> None:
    run_migrations(mongo_db)
    seed_baseline_observations(mongo_db)
    result = analyze_association(
        mongo_db,
        dataset_scope="LIVE",
        geo="BG",
        series_a=SeriesRef("supporting_sector", "energy_supply", "electricity_price"),
        series_b=SeriesRef("economic_activity", "nace_rev2_C", "electricity_consumption"),
        method="pearson",
    )
    assert result["status"] == "OK"
    assert result["dataset_scope"] == "LIVE"
    assert result["association"] is not None
    assert result["aligned_n"] >= 10
    # Presentation catalog uses research-backed price + mild consumption drift (not r=1).
    coef = result["association"]["coefficient"]
    assert coef is not None and math.isfinite(coef)
    stored = mongo_db["analysis_runs"].find_one({"id": result["id"], "dataset_scope": "LIVE"})
    assert stored is not None


def test_live_insufficient_data(mongo_db) -> None:
    run_migrations(mongo_db)
    result = analyze_association(
        mongo_db,
        dataset_scope="LIVE",
        geo="BG",
        series_a=SeriesRef("supporting_sector", "energy_supply", "electricity_price"),
        series_b=SeriesRef("economic_activity", "nace_rev2_C", "electricity_consumption"),
        method="pearson",
        persist=True,
    )
    assert result["status"] == "INSUFFICIENT_DATA"
    assert result.get("association") is None