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


def seed_relationships(db: Database) -> dict[str, int]:
    root = config_dir() / "relationships"
    path = root / "demo_edges.json"
    if not path.is_file():
        msg = f"missing {path}"
        raise FileNotFoundError(msg)

    data = _load_json(path)
    version = int(data.get("version", 1))
    now = datetime.now(UTC)
    counts = {"relationships": 0, "relationship_evidence": 0, "relationship_measurements": 0}

    for doc in data.get("relationships", []):
        payload = {
            **doc,
            "registry_version": version,
            "seeded_at": now,
        }
        scope = doc.get("dataset_scope", "DEMO")
        db["relationships"].replace_one(
            {"id": doc["id"], "dataset_scope": scope},
            payload,
            upsert=True,
        )
        counts["relationships"] += 1

    for doc in data.get("evidence", []):
        payload = {**doc, "registry_version": version, "seeded_at": now}
        scope = doc.get("dataset_scope", "DEMO")
        db["relationship_evidence"].replace_one(
            {"id": doc["id"], "dataset_scope": scope},
            payload,
            upsert=True,
        )
        counts["relationship_evidence"] += 1

    for doc in data.get("measurements", []):
        payload = {**doc, "registry_version": version, "seeded_at": now}
        scope = doc.get("dataset_scope", "DEMO")
        db["relationship_measurements"].replace_one(
            {"id": doc["id"], "dataset_scope": scope},
            payload,
            upsert=True,
        )
        counts["relationship_measurements"] += 1

    db["audit_events"].insert_one(
        {
            "type": "seed_relationships",
            "at": now,
            "counts": counts,
            "config_path": str(path),
        },
    )
    log("info", "seed relationships complete", **counts)
    return counts