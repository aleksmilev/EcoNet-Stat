"""Remove documents stored under the retired DEMO dataset scope.

The product now runs on a single LIVE scope: the baseline series, simulation registry and
sector links are re-seeded as LIVE. Any DEMO-scoped leftovers (observations, simulation
registry, relationships, models, analysis runs, quarantine rows) would otherwise linger and
could be served by scope-less queries. The audit trail and migration ledger are kept intact.
"""

from pymongo.database import Database

from econet_worker.log_util import log

MIGRATION_ID = "010_retire_demo_scope"

_PRESERVE = {"audit_events", "schema_migrations"}


def up(db: Database) -> None:
    removed: dict[str, int] = {}
    for name in sorted(db.list_collection_names()):
        if name in _PRESERVE or name.startswith("system."):
            continue
        result = db[name].delete_many({"dataset_scope": "DEMO"})
        if result.deleted_count:
            removed[name] = int(result.deleted_count)
    log("info", "retired DEMO scope documents", **removed)
