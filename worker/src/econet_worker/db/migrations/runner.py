from __future__ import annotations

import importlib
import pkgutil
from datetime import UTC, datetime
from pathlib import Path
from typing import Protocol

from pymongo.database import Database

from econet_worker.log_util import log


class Migration(Protocol):
    MIGRATION_ID: str

    def up(self, db: Database) -> None: ...


def _discover_migrations() -> list[Migration]:
    package_path = Path(__file__).parent
    migrations: list[Migration] = []
    for module_info in sorted(pkgutil.iter_modules([str(package_path)])):
        if not module_info.name[0].isdigit():
            continue
        module = importlib.import_module(f"econet_worker.db.migrations.{module_info.name}")
        if hasattr(module, "up") and hasattr(module, "MIGRATION_ID"):
            migrations.append(module)  # type: ignore[arg-type]
    migrations.sort(key=lambda m: m.MIGRATION_ID)  # type: ignore[attr-defined]
    return migrations


def applied_migration_ids(db: Database) -> set[str]:
    coll = db["schema_migrations"]
    return {doc["migration_id"] for doc in coll.find({}, {"migration_id": 1})}


def run_migrations(db: Database) -> int:
    applied = 0
    for migration in _discover_migrations():
        migration_id = migration.MIGRATION_ID  # type: ignore[attr-defined]
        if migration_id in applied_migration_ids(db):
            continue
        log("info", "applying migration", migration_id=migration_id)
        migration.up(db)  # type: ignore[attr-defined]
        db["schema_migrations"].insert_one(
            {
                "migration_id": migration_id,
                "applied_at": datetime.now(UTC),
            },
        )
        db["audit_events"].insert_one(
            {
                "type": "migration_applied",
                "migration_id": migration_id,
                "at": datetime.now(UTC),
            },
        )
        applied += 1
    return applied