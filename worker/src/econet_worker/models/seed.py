from __future__ import annotations

import json
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from pymongo.database import Database

from econet_worker.models.ast import validate_ast
from econet_worker.models.lifecycle import activate_model_pointer
from econet_worker.registry.paths import config_dir


def _models_path() -> Path:
    return config_dir() / "models" / "demo_expenditure_identity.json"


def seed_models(db: Database) -> dict[str, int]:
    path = _models_path()
    data = json.loads(path.read_text(encoding="utf-8"))
    version_cfg = int(data.get("version", 1))
    now = datetime.now(UTC)
    counts = {"models": 0, "activated": 0}

    for raw in data.get("models", []):
        if raw.get("dataset_scope") != "DEMO":
            msg = "Phase 15 seed only supports DEMO models"
            raise ValueError(msg)
        allowed_vars = {row["id"] for row in raw.get("inputs", [])}
        expr = raw["expression"]
        validate_ast(expr, allowed_vars=allowed_vars)

        doc: dict[str, Any] = {
            **raw,
            "registry_version": version_cfg,
            "seeded_at": now,
            "created_at": now,
        }
        db["relationship_models"].replace_one(
            {"id": raw["id"], "version": raw["version"], "dataset_scope": "DEMO"},
            doc,
            upsert=True,
        )
        counts["models"] += 1

        rel_id = raw["relationship_id"]
        rel = db["relationships"].find_one({"id": rel_id, "dataset_scope": "DEMO"})
        if not rel:
            msg = f"relationship {rel_id} not seeded"
            raise ValueError(msg)
        prior = rel.get("active_model_id")
        activated = activate_model_pointer(
            db,
            relationship_id=rel_id,
            dataset_scope="DEMO",
            model_id=raw["id"],
            version=int(raw["version"]),
            expected_previous=prior,
        )
        if not activated and prior is None:
            activated = activate_model_pointer(
                db,
                relationship_id=rel_id,
                dataset_scope="DEMO",
                model_id=raw["id"],
                version=int(raw["version"]),
                expected_previous=None,
            )
        if activated:
            counts["activated"] += 1

    return counts


def get_model(db: Database, model_id: str, *, dataset_scope: str) -> dict[str, Any] | None:
    return db["relationship_models"].find_one(
        {"id": model_id, "dataset_scope": dataset_scope, "status": "approved"},
        {"_id": 0},
        sort=[("version", -1)],
    )