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
    path = root / "sector_links.json"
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
        scope = doc.get("dataset_scope", "LIVE")
        db["relationships"].replace_one(
            {"id": doc["id"], "dataset_scope": scope},
            payload,
            upsert=True,
        )
        counts["relationships"] += 1

    for doc in data.get("evidence", []):
        payload = {**doc, "registry_version": version, "seeded_at": now}
        scope = doc.get("dataset_scope", "LIVE")
        db["relationship_evidence"].replace_one(
            {"id": doc["id"], "dataset_scope": scope},
            payload,
            upsert=True,
        )
        counts["relationship_evidence"] += 1

    for doc in data.get("measurements", []):
        payload = {**doc, "registry_version": version, "seeded_at": now}
        scope = doc.get("dataset_scope", "LIVE")
        db["relationship_measurements"].replace_one(
            {"id": doc["id"], "dataset_scope": scope},
            payload,
            upsert=True,
        )
        counts["relationship_measurements"] += 1

    # The config is the full registry for each scope it covers: remove retired entries.
    removed: dict[str, int] = {}
    for coll, key in (
        ("relationships", "relationships"),
        ("relationship_evidence", "evidence"),
        ("relationship_measurements", "measurements"),
    ):
        docs = data.get(key, [])
        removed[coll] = 0
        for scope in {d.get("dataset_scope", "LIVE") for d in docs} or {"LIVE"}:
            keep = [d["id"] for d in docs if d.get("dataset_scope", "LIVE") == scope]
            result = db[coll].delete_many({"dataset_scope": scope, "id": {"$nin": keep}})
            removed[coll] += int(result.deleted_count)

    db["audit_events"].insert_one(
        {
            "type": "seed_relationships",
            "removed": removed,
            "at": now,
            "counts": counts,
            "config_path": str(path),
        },
    )
    log("info", "seed relationships complete", **counts)
    return counts