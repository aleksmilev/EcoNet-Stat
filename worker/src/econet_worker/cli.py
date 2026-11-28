import argparse
import sys

from econet_worker.log_util import log
from econet_worker.mongo import ping_mongo


def cmd_idle() -> int:
    import time

    log("info", "worker idle", status="awaiting_scheduled_jobs")
    while True:
        time.sleep(300)
    return 0  # unreachable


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
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command == "health":
        return cmd_health()
    if args.command == "idle":
        return cmd_idle()

    parser.error(f"unknown command: {args.command}")
    return 2


if __name__ == "__main__":
    sys.exit(main())