import argparse
import sys

from econet_worker.db.connection import get_db
from econet_worker.db.init_db import init_database, seed_database
from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_demo import seed_demo_observations
from econet_worker.log_util import log
from econet_worker.mongo import ping_mongo
from econet_worker.registry.validate import validate_registries


def cmd_idle() -> int:
    import time

    log("info", "worker idle", status="awaiting_scheduled_jobs")
    while True:
        time.sleep(300)
    return 0  # unreachable


def cmd_registry_validate() -> int:
    outcome = validate_registries()
    if outcome.ok:
        log("info", "registry validation ok")
        return 0
    for err in outcome.errors:
        log("error", "registry validation failed", detail=err)
    return 1


def cmd_health() -> int:
    if ping_mongo():
        log("info", "health check ok", mongo="ok")
        return 0
    log("error", "health check failed", mongo="unreachable")
    return 1


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="econet_worker")
    sub = parser.add_subparsers(dest="command", required=True)
    sub.add_parser("health", help="Verify MongoDB connectivity")
    sub.add_parser("idle", help="Keep worker container running (Phase 01)")
    sub.add_parser("init-db", help="Apply pending schema migrations")
    sub.add_parser("seed-registries", help="Upsert config/ registries into MongoDB")
    sub.add_parser("seed-demo", help="Ingest DEMO observation fixtures via normalization pipeline")
    registry = sub.add_parser("registry", help="Registry commands")
    registry_sub = registry.add_subparsers(dest="registry_command", required=True)
    registry_sub.add_parser("validate", help="Validate config/ against JSON Schema")
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command == "init-db":
        return init_database()
    if args.command == "seed-registries":
        return seed_database()
    if args.command == "seed-demo":
        db = get_db()
        run_migrations(db)
        seed_demo_observations(db)
        return 0
    if args.command == "health":
        return cmd_health()
    if args.command == "idle":
        return cmd_idle()
    if args.command == "registry" and args.registry_command == "validate":
        return cmd_registry_validate()

    parser.error(f"unknown command: {args.command}")
    return 2


if __name__ == "__main__":
    sys.exit(main())