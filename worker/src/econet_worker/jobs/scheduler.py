from __future__ import annotations

import os
from zoneinfo import ZoneInfo

from apscheduler.schedulers.background import BackgroundScheduler
from pymongo.database import Database

from econet_worker.collectors.sources import list_source_configs
from econet_worker.jobs.repository import JobRepository, SchedulerStateRepository
from econet_worker.log_util import log


def collection_enabled() -> bool:
    raw = os.environ.get("COLLECTION_ENABLED", "true").strip().lower()
    return raw in {"1", "true", "yes", "on"}


def _enqueue_enabled_sources(db: Database) -> None:
    if not collection_enabled():
        log("info", "collection disabled; skip enqueue")
        return
    if SchedulerStateRepository(db).is_paused():
        return
    repo = JobRepository(db)
    for source in list_source_configs():
        if not source.get("enabled"):
            continue
        if source.get("coverage_status") == "blocked":
            continue
        job_id = repo.enqueue_collect_coalesced(source["id"])
        if job_id:
            log("info", "enqueued collect job", source_id=source["id"], job_id=job_id)


def _tick_source(db: Database, source_id: str) -> None:
    if not collection_enabled():
        return
    if SchedulerStateRepository(db).is_paused():
        return
    job_id = JobRepository(db).enqueue_collect_coalesced(source_id)
    if job_id:
        log("info", "scheduled collect enqueued", source_id=source_id, job_id=job_id)


def _cron_kwargs(cron: str) -> dict[str, str]:
    parts = cron.split()
    if len(parts) != 5:
        msg = f"invalid cron {cron!r}"
        raise ValueError(msg)
    minute, hour, day, month, day_of_week = parts
    return {
        "minute": minute,
        "hour": hour,
        "day": day,
        "month": month,
        "day_of_week": day_of_week,
    }


def build_scheduler(db: Database) -> BackgroundScheduler:
    scheduler = BackgroundScheduler()
    scheduler.add_job(
        lambda: _enqueue_enabled_sources(db),
        "interval",
        hours=1,
        id="hourly_coalesce_check",
        replace_existing=True,
    )
    for source in list_source_configs():
        if not source.get("enabled") or source.get("coverage_status") == "blocked":
            continue
        schedule = source.get("schedule") or {}
        cron = schedule.get("cron")
        if not cron:
            continue
        tz_name = schedule.get("timezone", "Europe/Sofia")
        tz = ZoneInfo(tz_name)
        kwargs = _cron_kwargs(cron)
        scheduler.add_job(
            lambda sid=source["id"]: _tick_source(db, sid),
            "cron",
            timezone=tz,
            id=f"collect_{source['id']}",
            replace_existing=True,
            **kwargs,
        )
    return scheduler