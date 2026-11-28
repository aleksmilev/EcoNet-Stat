import os
from pathlib import Path


def repo_root() -> Path:
    env = os.environ.get("ECONET_STAT_ROOT")
    if env:
        root = Path(env).resolve()
        if (root / "config").is_dir() or (root / "compose.yaml").is_file():
            return root
        msg = "ECONET_STAT_ROOT must contain config/ or compose.yaml"
        raise RuntimeError(msg)

    here = Path(__file__).resolve()
    for parent in here.parents:
        if (parent / "compose.yaml").is_file():
            return parent
    msg = "Could not locate repo root (set ECONET_STAT_ROOT)"
    raise RuntimeError(msg)


def schema_dir() -> Path:
    return repo_root() / "contracts" / "json-schema"


def config_dir() -> Path:
    return repo_root() / "config"