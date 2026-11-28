from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path

from pymongo.database import Database

from econet_worker.db.repos.registries import RegistryRepository
from econet_worker.log_util import log
from econet_worker.registry.paths import config_dir, repo_root


def _load_json(path: Path) -> dict:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def seed_registries(db: Database) -> dict[str, int]:
    root = config_dir()
    repo = RegistryRepository(db)
    counts: dict[str, int] = {}

    presentation = _load_json(root / "sectors" / "presentation_sectors.json")
    supporting = _load_json(root / "sectors" / "supporting_entities.json")
    version = int(presentation.get("version", 1))
    sectors = presentation.get("sectors", []) + supporting.get("sectors", [])
    counts["sectors"] = repo.upsert_many("sectors", sectors, registry_version=version)

    activities = _load_json(root / "sectors" / "economic_activities.json")
    version = int(activities.get("version", 1))
    counts["economic_activities"] = repo.upsert_many(
        "economic_activities",
        activities.get("activities", []),
        registry_version=version,
    )

    mappings = _load_json(root / "sectors" / "sector_mappings.json")
    version = int(mappings.get("version", 1))
    counts["sector_mappings"] = repo.upsert_many(
        "sector_mappings",
        mappings.get("mappings", []),
        registry_version=version,
    )

    indicators = _load_json(root / "indicators" / "indicators.json")
    version = int(indicators.get("version", 1))
    counts["indicators"] = repo.upsert_many(
        "indicators",
        indicators.get("indicators", []),
        registry_version=version,
    )

    sources_dir = root / "sources"
    source_docs: list[dict] = []
    subscription_docs: list[dict] = []
    for path in sorted(sources_dir.glob("*.json")):
        src = _load_json(path)
        source_docs.append({k: v for k, v in src.items() if k != "indicator_mappings"})
        subscription_docs.append(
            {
                "id": src["id"],
                "source_id": src["id"],
                "enabled": src.get("enabled", False),
                "schedule": src.get("schedule", {}),
                "dataset_id": src.get("dataset_id"),
                "frequency": src.get("frequency"),
                "parser_version": src.get("parser_version"),
            },
        )

    counts["sources"] = repo.upsert_many("sources", source_docs, registry_version=1)
    counts["source_subscriptions"] = repo.upsert_many(
        "source_subscriptions",
        subscription_docs,
        registry_version=1,
    )

    db["audit_events"].insert_one(
        {
            "type": "seed_registries",
            "at": datetime.now(UTC),
            "counts": counts,
            "config_root": str(repo_root() / "config"),
        },
    )
    log("info", "seed registries complete", **counts)
    return counts