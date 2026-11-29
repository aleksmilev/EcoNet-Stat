import argparse
import json
import sys
from pathlib import Path

from econet_worker.collectors.runner import run_collect
from econet_worker.collectors.sources import list_source_configs
from econet_worker.db.connection import get_db
from econet_worker.db.init_db import init_database, seed_database
from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_baseline import seed_baseline_observations
from econet_worker.db.seed_relationships import seed_relationships
from econet_worker.db.seed_simulation import seed_simulation
from econet_worker.gemini.workflow_b import propose_relationship
from econet_worker.jobs.loop import run_claim_loop
from econet_worker.jobs.repository import JobRepository, SchedulerStateRepository
from econet_worker.jobs.scheduler import _enqueue_enabled_sources, build_scheduler
from econet_worker.log_util import log
from econet_worker.models.ast import validate_ast
from econet_worker.models.lifecycle import rollback_model_pointer
from econet_worker.models.seed import get_model, seed_models
from econet_worker.mongo import ping_mongo
from econet_worker.normalization.simulation_ingest import ingest_simulation_candidate
from econet_worker.registry.validate import validate_registries
from econet_worker.statistics.run import analyze_association
from econet_worker.statistics.series_ref import SeriesRef
from econet_worker.validation.outcomes import IngestOutcome
from econet_worker.validation.simulation_schemas import (
    HourlyTemplateCandidate,
    NeighborEffectCandidate,
    PresetCandidate,
    SimulationProfileCandidate,
)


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


def cmd_sources_list() -> int:
    for src in list_source_configs():
        log(
            "info",
            "source",
            id=src["id"],
            enabled=src.get("enabled"),
            coverage=src.get("coverage_status"),
            dataset=src.get("dataset_id"),
        )
    return 0


def cmd_extract(source_id: str) -> int:
    db = get_db()
    run_migrations(db)
    try:
        run_collect(db, source_id, extract_mode=True, dry_run=False)
    except RuntimeError as exc:
        log("error", "extract failed", detail=str(exc))
        return 1
    return 0


def cmd_collect(source_id: str, force: bool) -> int:
    db = get_db()
    run_migrations(db)
    try:
        run_collect(db, source_id, force=force)
    except RuntimeError as exc:
        log("error", "collect failed", detail=str(exc))
        return 1
    return 0


def cmd_run() -> int:
    db = get_db()
    run_migrations(db)
    _enqueue_enabled_sources(db)
    scheduler = build_scheduler(db)
    scheduler.start()
    log("info", "scheduler started", paused=SchedulerStateRepository(db).is_paused())
    try:
        run_claim_loop(db)
    finally:
        scheduler.shutdown(wait=False)
    return 0


def cmd_jobs_list(status: str | None) -> int:
    db = get_db()
    run_migrations(db)
    repo = JobRepository(db)
    for job in repo.list_jobs(limit=50, status=status):
        log(
            "info",
            "job",
            job_id=job["job_id"],
            status=job["status"],
            resource_id=job["resource_id"],
            attempt=job.get("attempt"),
            last_error=job.get("last_error"),
        )
    return 0


def cmd_jobs_replay(job_id: str) -> int:
    db = get_db()
    run_migrations(db)
    repo = JobRepository(db)
    if not repo.replay(job_id):
        log("error", "replay failed", job_id=job_id)
        return 1
    log("info", "job replayed", job_id=job_id)
    return 0


def cmd_scheduler_pause(paused: bool) -> int:
    db = get_db()
    run_migrations(db)
    SchedulerStateRepository(db).set_paused(paused)
    log("info", "scheduler state", paused=paused)
    return 0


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
    sub.add_parser("idle", help="Keep worker container running without scheduler")
    sub.add_parser("run", help="Start scheduler and job claim loop")
    sub.add_parser("init-db", help="Apply pending schema migrations")
    sub.add_parser("seed-registries", help="Upsert config/ registries into MongoDB")
    sub.add_parser("seed-baseline", help="Ingest sector energy baseline series via normalization pipeline")
    sub.add_parser("seed-relationships", help="Replace structural relationships from config/relationships/")
    sub.add_parser(
        "seed-simulation",
        help="Replace simulation registry from config/simulation/",
    )
    registry = sub.add_parser("registry", help="Registry commands")
    registry_sub = registry.add_subparsers(dest="registry_command", required=True)
    registry_sub.add_parser("validate", help="Validate config/ against JSON Schema")
    sub.add_parser("sources", help="List registered sources")
    collect = sub.add_parser("collect", help="Fetch and ingest a source subscription")
    collect.add_argument("--source", required=True, help="Source id from config/sources/")
    collect.add_argument(
        "--force",
        action="store_true",
        help="Collect verified sources even if enabled=false",
    )
    extract = sub.add_parser("extract", help="Workflow A Gemini extraction (indicative sources)")
    extract.add_argument("--source", required=True, help="Source id from config/sources/")
    ingest_sim = sub.add_parser(
        "ingest-simulation-candidate",
        help="Validate and upsert a simulation registry candidate JSON file",
    )
    ingest_sim.add_argument(
        "--file",
        required=True,
        help="Path to JSON candidate (profile|neighbor|preset|hourly)",
    )
    jobs = sub.add_parser("jobs", help="Job queue commands")
    jobs_sub = jobs.add_subparsers(dest="jobs_command", required=True)
    jobs_list = jobs_sub.add_parser("list", help="List recent jobs")
    jobs_list.add_argument("--status", default=None)
    jobs_replay = jobs_sub.add_parser("replay", help="Replay a dead-letter job")
    jobs_replay.add_argument("--job-id", required=True)
    scheduler = sub.add_parser("scheduler", help="Scheduler controls")
    scheduler_sub = scheduler.add_subparsers(dest="scheduler_command", required=True)
    scheduler_sub.add_parser("pause", help="Pause automatic enqueue")
    scheduler_sub.add_parser("resume", help="Resume automatic enqueue")
    analyze = sub.add_parser("analyze-association", help="Align series and compute association (writes analysis_runs)")
    analyze.add_argument("--scope", default="LIVE", choices=["LIVE"])
    analyze.add_argument("--geo", default="BG")
    analyze.add_argument("--entity-kind-a", required=True, choices=["economic_activity", "supporting_sector"])
    analyze.add_argument("--entity-a", required=True)
    analyze.add_argument("--indicator-a", required=True)
    analyze.add_argument("--entity-kind-b", required=True, choices=["economic_activity", "supporting_sector"])
    analyze.add_argument("--entity-b", required=True)
    analyze.add_argument("--indicator-b", required=True)
    analyze.add_argument("--method", default="pearson", choices=["pearson", "spearman"])
    propose = sub.add_parser("propose-relationship", help="Workflow B relationship proposal")
    propose.add_argument("--relationship-id", required=True)
    propose.add_argument("--scope", default="LIVE", choices=["LIVE"])
    sub.add_parser("seed-models", help="Upsert relationship models from config/models/")
    validate_model = sub.add_parser("validate-model", help="Validate stored model AST")
    validate_model.add_argument("--id", required=True)
    validate_model.add_argument("--scope", default="LIVE", choices=["LIVE"])
    rollback = sub.add_parser("rollback-model", help="Rollback active model pointer")
    rollback.add_argument("--relationship-id", required=True)
    rollback.add_argument("--model-id", required=True)
    rollback.add_argument("--to-version", type=int, required=True)
    rollback.add_argument("--scope", default="LIVE", choices=["LIVE"])
    rollback.add_argument(
        "--confirm",
        action="store_true",
        help="Required: rollback changes the active production model pointer",
    )
    return parser


def main(argv: list[str] | None = None) -> int:
    parser = build_parser()
    args = parser.parse_args(argv)

    if args.command == "init-db":
        return init_database()
    if args.command == "seed-registries":
        return seed_database()
    if args.command == "seed-baseline":
        db = get_db()
        run_migrations(db)
        seed_baseline_observations(db)
        return 0
    if args.command == "seed-relationships":
        db = get_db()
        run_migrations(db)
        seed_relationships(db)
        return 0
    if args.command == "seed-simulation":
        db = get_db()
        run_migrations(db)
        seed_simulation(db)
        return 0
    if args.command == "seed-models":
        db = get_db()
        run_migrations(db)
        seed_models(db)
        return 0
    if args.command == "validate-model":
        db = get_db()
        run_migrations(db)
        model = get_model(db, args.id, dataset_scope=args.scope)
        if not model:
            log("error", "model not found or not approved", id=args.id)
            return 1
        allowed = {row["id"] for row in model.get("inputs", [])}
        validate_ast(model["expression"], allowed_vars=allowed)
        log("info", "model AST ok", id=args.id)
        return 0
    if args.command == "rollback-model":
        if not args.confirm:
            log("error", "rollback-model changes the active model pointer; pass --confirm")
            return 1
        db = get_db()
        run_migrations(db)
        ok = rollback_model_pointer(
            db,
            relationship_id=args.relationship_id,
            dataset_scope=args.scope,
            model_id=args.model_id,
            version=args.to_version,
        )
        return 0 if ok else 1
    if args.command == "propose-relationship":
        db = get_db()
        run_migrations(db)
        try:
            result = propose_relationship(db, relationship_id=args.relationship_id, dataset_scope=args.scope)
        except ValueError as exc:
            log("error", "propose-relationship failed", detail=str(exc))
            return 1
        print(json.dumps(result, indent=2, default=str))
        return 0
    if args.command == "analyze-association":
        db = get_db()
        run_migrations(db)
        series_a = SeriesRef(args.entity_kind_a, args.entity_a, args.indicator_a)
        series_b = SeriesRef(args.entity_kind_b, args.entity_b, args.indicator_b)
        result = analyze_association(
            db,
            dataset_scope=args.scope,
            geo=args.geo,
            series_a=series_a,
            series_b=series_b,
            method=args.method,
        )
        print(json.dumps(result, indent=2, default=str))
        return 0
    if args.command == "health":
        return cmd_health()
    if args.command == "idle":
        return cmd_idle()
    if args.command == "run":
        return cmd_run()
    if args.command == "registry" and args.registry_command == "validate":
        return cmd_registry_validate()
    if args.command == "sources":
        return cmd_sources_list()
    if args.command == "collect":
        return cmd_collect(args.source, args.force)
    if args.command == "extract":
        return cmd_extract(args.source)
    if args.command == "ingest-simulation-candidate":
        db = get_db()
        run_migrations(db)
        raw = json.loads(Path(args.file).read_text(encoding="utf-8"))
        kind = raw.get("kind") or raw.get("candidate_kind")
        if kind in (None, "profile", "simulation_profile") and "sector_id" in raw and "base" in raw:
            cand = SimulationProfileCandidate.model_validate({**raw, "sector_id": raw.get("sector_id", raw.get("id"))})
        elif kind in ("neighbor", "neighbor_effect") or ("neighbor_id" in raw and "spill" in raw):
            cand = NeighborEffectCandidate.model_validate(raw)
        elif kind in ("preset", "simulation_preset") or ("status_type" in raw and "params" in raw):
            cand = PresetCandidate.model_validate(raw)
        elif kind in ("hourly", "hourly_template") or raw.get("kind") == "presentation_template":
            cand = HourlyTemplateCandidate.model_validate(raw)
        else:
            log("error", "unknown simulation candidate shape", keys=list(raw.keys()))
            return 1
        outcome = ingest_simulation_candidate(db, cand)
        log("info", "ingest-simulation-candidate", outcome=outcome.value)
        return 0 if outcome != IngestOutcome.QUARANTINED else 1
    if args.command == "jobs" and args.jobs_command == "list":
        return cmd_jobs_list(args.status)
    if args.command == "jobs" and args.jobs_command == "replay":
        return cmd_jobs_replay(args.job_id)
    if args.command == "scheduler" and args.scheduler_command == "pause":
        return cmd_scheduler_pause(True)
    if args.command == "scheduler" and args.scheduler_command == "resume":
        return cmd_scheduler_pause(False)

    parser.error(f"unknown command: {args.command}")
    return 2


if __name__ == "__main__":
    sys.exit(main())