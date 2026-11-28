from econet_worker.db.connection import get_db
from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed import seed_registries
from econet_worker.log_util import log


def init_database() -> int:
    db = get_db()
    applied = run_migrations(db)
    log("info", "init-db complete", migrations_applied=applied)
    return 0


def seed_database() -> int:
    db = get_db()
    run_migrations(db)
    counts = seed_registries(db)
    presentation = db["sectors"].count_documents({"kind": "presentation"})
    if presentation != 8:
        log("warn", "expected 8 presentation sectors", found=presentation)
    log("info", "seed-registries summary", presentation_sectors=presentation, **counts)
    return 0