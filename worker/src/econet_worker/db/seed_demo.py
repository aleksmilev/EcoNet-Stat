from __future__ import annotations

import json
from pathlib import Path

from pymongo.database import Database

from econet_worker.log_util import log
from econet_worker.normalization.pipeline import ingest_candidate
from econet_worker.registry.paths import repo_root
from econet_worker.validation.outcomes import IngestOutcome
from econet_worker.validation.schemas import ObservationCandidate

# label, year, half, period_start, period_end_exclusive
_PERIODS: list[tuple[str, str, str, str, str]] = [
    ("2020-H1", "2020", "H1", "2020-01-01", "2020-07-01"),
    ("2020-H2", "2020", "H2", "2020-07-01", "2021-01-01"),
    ("2021-H1", "2021", "H1", "2021-01-01", "2021-07-01"),
    ("2021-H2", "2021", "H2", "2021-07-01", "2022-01-01"),
    ("2022-H1", "2022", "H1", "2022-01-01", "2022-07-01"),
    ("2022-H2", "2022", "H2", "2022-07-01", "2023-01-01"),
    ("2023-H1", "2023", "H1", "2023-01-01", "2023-07-01"),
    ("2023-H2", "2023", "H2", "2023-07-01", "2024-01-01"),
    ("2024-H1", "2024", "H1", "2024-01-01", "2024-07-01"),
    ("2024-H2", "2024", "H2", "2024-07-01", "2025-01-01"),
    ("2025-H1", "2025", "H1", "2025-01-01", "2025-07-01"),
    ("2025-H2", "2025", "H2", "2025-07-01", "2026-01-01"),
]


def _fixtures_dir() -> Path:
    return repo_root() / "contracts" / "fixtures"


def _period_model(start: str, end_exclusive: str, frequency: str = "semi_annual") -> dict:
    return {"start": start, "end_exclusive": end_exclusive, "frequency": frequency}


def _base_candidate(
    *,
    activity_id: str,
    indicator_id: str,
    period: dict,
    dimensions: dict,
    value: float,
    unit: str,
    dataset_id: str,
    source_document_id: str,
    source_id: str,
    retrieved_at: str,
    locator_url: str,
    cell: str | None = None,
) -> ObservationCandidate:
    locator: dict = {"url": locator_url}
    if cell:
        locator["cell"] = cell
    return ObservationCandidate.model_validate(
        {
            "dataset_scope": "DEMO",
            "activity_id": activity_id,
            "indicator_id": indicator_id,
            "geo": "BG",
            "period": period,
            "dimensions": dimensions,
            "value": value,
            "unit": unit,
            "value_type": "reported",
            "missing_reason": None,
            "quality_flags": [],
            "source_id": source_id,
            "dataset_id": dataset_id,
            "source_document_id": source_document_id,
            "source_locator": locator,
            "retrieved_at": retrieved_at,
            "number_locale": "en",
        },
    )


def _expand_presentation_catalog(path: Path) -> list[ObservationCandidate]:
    catalog = json.loads(path.read_text(encoding="utf-8"))
    source_id = catalog["source_id"]
    retrieved_at = catalog["retrieved_at"]
    prices: dict[str, float] = {k: float(v) for k, v in catalog["prices_eur_per_mwh"].items()}
    price_dims = catalog["price_dimensions"]
    year_factors: dict[str, float] = {k: float(v) for k, v in catalog["year_factors"].items()}
    co2_intensity: dict[str, float] = {
        k: float(v) for k, v in (catalog.get("co2_intensity_kg_per_mwh") or {}).items()
    }
    candidates: list[ObservationCandidate] = []
    # activity_id → year → annual MWh (for co2_direct annual series)
    annual_mwh: dict[str, dict[str, float]] = {}

    for label, year, half, start, end in _PERIODS:
        price = prices[label]
        candidates.append(
            _base_candidate(
                activity_id="energy_supply",
                indicator_id="electricity_price",
                period=_period_model(start, end),
                dimensions=price_dims,
                value=round(price, 1),
                unit="EUR_per_MWh",
                dataset_id="DEMO_PRESENTATION_PRICE",
                source_document_id="demo-presentation-price",
                source_id=source_id,
                retrieved_at=retrieved_at,
                locator_url="https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_205",
                cell=f"DEMO/BG/{label}/I_TAX",
            ),
        )

        for series in catalog["consumption_series"]:
            activity_id = series["activity_id"]
            base = float(series["base_semi_annual_mwh"])
            season = float(series["season"][half])
            yf = float(year_factors[year])
            consumption = round(base * yf * season, 1)
            expenditure = round(consumption * price, 2)
            sector = series["presentation_sector_id"]
            dataset_cons = f"DEMO_PRESENTATION_CONS_{activity_id.upper()}"
            dataset_exp = f"DEMO_PRESENTATION_EXP_{activity_id.upper()}"
            doc_cons = f"demo-presentation-cons-{sector}"
            doc_exp = f"demo-presentation-exp-{sector}"

            annual_mwh.setdefault(activity_id, {})
            annual_mwh[activity_id][year] = annual_mwh[activity_id].get(year, 0.0) + consumption

            candidates.append(
                _base_candidate(
                    activity_id=activity_id,
                    indicator_id="electricity_consumption",
                    period=_period_model(start, end),
                    dimensions={"energy_boundary": "final"},
                    value=consumption,
                    unit="MWh",
                    dataset_id=dataset_cons,
                    source_document_id=doc_cons,
                    source_id=source_id,
                    retrieved_at=retrieved_at,
                    locator_url="file://contracts/fixtures/demo_presentation_catalog.json",
                    cell=f"DEMO/{sector}/{activity_id}/{label}/consumption",
                ),
            )
            candidates.append(
                _base_candidate(
                    activity_id=activity_id,
                    indicator_id="energy_expenditure",
                    period=_period_model(start, end),
                    dimensions={"price_basis": "nominal"},
                    value=expenditure,
                    unit="EUR",
                    dataset_id=dataset_exp,
                    source_document_id=doc_exp,
                    source_id=source_id,
                    retrieved_at=retrieved_at,
                    locator_url="file://contracts/fixtures/demo_presentation_catalog.json",
                    cell=f"DEMO/{sector}/{activity_id}/{label}/expenditure",
                ),
            )

    # Annual CO₂ = annual MWh × kg/MWh / 1000 → t_CO2 (presentation-scale)
    sector_by_activity = {
        s["activity_id"]: s["presentation_sector_id"] for s in catalog["consumption_series"]
    }
    for activity_id, by_year in annual_mwh.items():
        intensity = co2_intensity.get(activity_id)
        if intensity is None:
            continue
        sector = sector_by_activity.get(activity_id, activity_id)
        for year, mwh in by_year.items():
            co2_t = round(mwh * intensity / 1000.0, 3)
            candidates.append(
                _base_candidate(
                    activity_id=activity_id,
                    indicator_id="co2_direct",
                    period=_period_model(
                        f"{year}-01-01",
                        f"{int(year) + 1}-01-01",
                        frequency="annual",
                    ),
                    dimensions={},
                    value=co2_t,
                    unit="t_CO2",
                    dataset_id=f"DEMO_PRESENTATION_CO2_{activity_id.upper()}",
                    source_document_id=f"demo-presentation-co2-{sector}",
                    source_id=source_id,
                    retrieved_at=retrieved_at,
                    locator_url="file://contracts/fixtures/demo_presentation_catalog.json",
                    cell=f"DEMO/{sector}/{activity_id}/{year}/co2_direct",
                ),
            )

    return candidates


def _load_loose_fixture_candidates() -> list[ObservationCandidate]:
    directory = _fixtures_dir()
    paths = sorted(directory.glob("candidate_demo_*.json"))
    candidates: list[ObservationCandidate] = []
    for path in paths:
        raw = json.loads(path.read_text(encoding="utf-8"))
        if raw.get("dataset_scope") != "DEMO":
            msg = f"{path.name} must use dataset_scope DEMO"
            raise ValueError(msg)
        candidates.append(ObservationCandidate.model_validate(raw))
    return candidates


def _load_demo_candidates() -> list[ObservationCandidate]:
    directory = _fixtures_dir()
    catalog_path = directory / "demo_presentation_catalog.json"
    candidates: list[ObservationCandidate] = []
    if catalog_path.is_file():
        candidates.extend(_expand_presentation_catalog(catalog_path))
    candidates.extend(_load_loose_fixture_candidates())
    return candidates


def seed_demo_observations(db: Database) -> dict[str, int]:
    counts = {"ingested": 0, "unchanged": 0, "quarantined": 0}
    for candidate in _load_demo_candidates():
        result = ingest_candidate(db, candidate)
        if result.outcome in (IngestOutcome.VALIDATED, IngestOutcome.VALIDATED_WITH_WARNING):
            counts["ingested"] += 1
        elif result.outcome == IngestOutcome.UNCHANGED:
            counts["unchanged"] += 1
        elif result.outcome == IngestOutcome.QUARANTINED:
            counts["quarantined"] += 1
    log("info", "seed-demo complete", **counts)
    return counts
