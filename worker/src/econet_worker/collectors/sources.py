from __future__ import annotations

import json
from functools import lru_cache
from typing import Any

from econet_worker.registry.paths import config_dir


@lru_cache(maxsize=1)
def list_source_configs() -> list[dict[str, Any]]:
    root = config_dir() / "sources"
    configs: list[dict[str, Any]] = []
    for path in sorted(root.glob("*.json")):
        data = json.loads(path.read_text(encoding="utf-8"))
        data["_config_path"] = str(path)
        configs.append(data)
    return configs


def get_source_config(source_id: str) -> dict[str, Any]:
    for cfg in list_source_configs():
        if cfg["id"] == source_id:
            return cfg
    msg = f"unknown source id {source_id!r}"
    raise KeyError(msg)