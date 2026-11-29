from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

from pymongo.database import Database

from econet_worker.log_util import log
from econet_worker.registry.paths import config_dir


def _load_json(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def _primary_activity_map(db: Database) -> dict[str, str]:
    """presentation_sector_id → preferred economic_activity_id."""
    mapping: dict[str, str] = {}
    for doc in db["sector_mappings"].find({}):
        ps = doc.get("presentation_sector_id")
        ea = doc.get("economic_activity_id")
        if not ps or not ea:
            continue
        strength = doc.get("mapping_strength", "")
        if ps not in mapping or strength == "primary":
            mapping[ps] = ea
    return mapping


def _latest_obs_value(
    db: Database,
    *,
    activity_id: str,
    indicator_id: str,
    dataset_scope: str = "LIVE",
) -> float | None:
    cursor = (
        db["observations"]
        .find(
            {
                "dataset_scope": dataset_scope,
                "activity_id": activity_id,
                "indicator_id": indicator_id,
                "geo": "BG",
                "value": {"$ne": None},
            },
            {"value": 1, "period.start": 1},
        )
        .sort("period.start", -1)
        .limit(1)
    )
    docs = list(cursor)
    if not docs:
        return None
    try:
        return float(docs[0]["value"])
    except (TypeError, ValueError, KeyError):
        return None


def _prune(db: Database, collection: str, dataset_scope: str, key: str, keep: list[str]) -> int:
    result = db[collection].delete_many({"dataset_scope": dataset_scope, key: {"$nin": keep}})
    return int(result.deleted_count)


def seed_simulation(db: Database) -> dict[str, int]:
    root = config_dir() / "simulation"
    profiles_path = root / "sector_profiles.json"
    neighbors_path = root / "neighbor_effects.json"
    presets_path = root / "presets.json"
    hourly_path = root / "hourly_templates.json"

    for path in (profiles_path, neighbors_path, presets_path, hourly_path):
        if not path.is_file():
            msg = f"missing {path}"
            raise FileNotFoundError(msg)

    profiles_data = _load_json(profiles_path)
    neighbors_data = _load_json(neighbors_path)
    presets_data = _load_json(presets_path)
    hourly_data = _load_json(hourly_path)

    dataset_scope = str(profiles_data.get("dataset_scope", "LIVE"))
    version = int(profiles_data.get("version", 1))
    now = datetime.now(UTC)
    activity_map = _primary_activity_map(db)

    counts = {
        "simulation_sector_profiles": 0,
        "simulation_neighbor_effects": 0,
        "simulation_presets": 0,
        "simulation_hourly_templates": 0,
    }

    for doc in profiles_data.get("profiles", []):
        sector_id = doc["id"]
        base = dict(doc.get("base") or {})
        bridge: dict = {}
        activity_id = activity_map.get(sector_id)
        if activity_id:
            energy = _latest_obs_value(
                db,
                activity_id=activity_id,
                indicator_id="electricity_consumption",
                dataset_scope=dataset_scope,
            )
            cost = _latest_obs_value(
                db,
                activity_id=activity_id,
                indicator_id="energy_expenditure",
                dataset_scope=dataset_scope,
            )
            if energy is not None:
                bridge["observation_energy"] = energy
            if cost is not None:
                bridge["observation_cost"] = cost
            bridge["activity_id"] = activity_id
            # `base` stays from config for evaluate parity; observations are attached as a bridge.

        payload = {
            **doc,
            "dataset_scope": dataset_scope,
            "base": base,
            "observation_bridge": bridge or None,
            "registry_version": version,
            "seeded_at": now,
        }
        db["simulation_sector_profiles"].replace_one(
            {"dataset_scope": dataset_scope, "id": sector_id},
            payload,
            upsert=True,
        )
        counts["simulation_sector_profiles"] += 1

    for doc in neighbors_data.get("effects", []):
        payload = {
            **doc,
            "dataset_scope": dataset_scope,
            "registry_version": version,
            "seeded_at": now,
        }
        db["simulation_neighbor_effects"].replace_one(
            {"dataset_scope": dataset_scope, "id": doc["id"]},
            payload,
            upsert=True,
        )
        counts["simulation_neighbor_effects"] += 1

    for doc in presets_data.get("presets", []):
        payload = {
            **doc,
            "dataset_scope": dataset_scope,
            "registry_version": version,
            "seeded_at": now,
        }
        db["simulation_presets"].replace_one(
            {"dataset_scope": dataset_scope, "id": doc["id"]},
            payload,
            upsert=True,
        )
        counts["simulation_presets"] += 1

    for doc in hourly_data.get("templates", []):
        payload = {
            **doc,
            "dataset_scope": dataset_scope,
            "registry_version": version,
            "seeded_at": now,
        }
        db["simulation_hourly_templates"].replace_one(
            {"dataset_scope": dataset_scope, "sector_id": doc["sector_id"]},
            payload,
            upsert=True,
        )
        counts["simulation_hourly_templates"] += 1

    # The config is the full registry: drop documents (e.g. retired sector links) it no longer lists.
    removed = {
        "simulation_sector_profiles": _prune(
            db, "simulation_sector_profiles", dataset_scope, "id",
            [d["id"] for d in profiles_data.get("profiles", [])],
        ),
        "simulation_neighbor_effects": _prune(
            db, "simulation_neighbor_effects", dataset_scope, "id",
            [d["id"] for d in neighbors_data.get("effects", [])],
        ),
        "simulation_presets": _prune(
            db, "simulation_presets", dataset_scope, "id",
            [d["id"] for d in presets_data.get("presets", [])],
        ),
        "simulation_hourly_templates": _prune(
            db, "simulation_hourly_templates", dataset_scope, "sector_id",
            [d["sector_id"] for d in hourly_data.get("templates", [])],
        ),
    }

    db["audit_events"].insert_one(
        {
            "type": "seed_simulation",
            "removed": removed,
            "at": now,
            "counts": counts,
            "config_path": str(root),
            "dataset_scope": dataset_scope,
        },
    )
    log("info", "seed simulation complete", **counts)
    return counts
