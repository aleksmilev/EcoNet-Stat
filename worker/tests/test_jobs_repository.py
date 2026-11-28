from datetime import UTC, datetime, timedelta

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.jobs.executor import execute_job
from econet_worker.jobs.models import JobStatus
from econet_worker.jobs.repository import JobRepository, SchedulerStateRepository
from econet_worker.jobs.scheduler import _enqueue_enabled_sources


def test_coalesce_skips_duplicate_pending(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = JobRepository(mongo_db)
    first = repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    second = repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    assert first is not None
    assert second is None


def test_claim_exclusive(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = JobRepository(mongo_db)
    repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    job = repo.claim_next("worker-a")
    assert job is not None
    assert repo.claim_next("worker-b") is None


def test_lease_expiry_reclaim(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = JobRepository(mongo_db)
    job_id = repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    assert job_id
    claimed = repo.claim_next("worker-a")
    assert claimed is not None
    past = datetime.now(UTC) - timedelta(seconds=1)
    mongo_db["collection_jobs"].update_one(
        {"job_id": claimed["job_id"]},
        {"$set": {"lease_until": past}},
    )
    attempt_before = int(claimed["attempt"])
    reclaimed = repo.claim_next("worker-b")
    assert reclaimed is not None
    assert reclaimed["job_id"] == claimed["job_id"]
    assert reclaimed["lease_owner"] == "worker-b"
    assert int(reclaimed["attempt"]) == attempt_before
    assert int(reclaimed.get("reclaim_count", 0)) >= 1


def test_complete_frees_coalesce_slot(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = JobRepository(mongo_db)
    first = repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    assert first is not None
    job = repo.claim_next("worker-a")
    assert job is not None
    assert repo.complete(job, "worker-a")
    second = repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    assert second is not None


def test_collection_disabled_skips_enqueue(mongo_db, monkeypatch) -> None:
    run_migrations(mongo_db)
    monkeypatch.setenv("COLLECTION_ENABLED", "false")
    _enqueue_enabled_sources(mongo_db)
    assert mongo_db["collection_jobs"].count_documents({}) == 0


def test_stale_fence_rejects_complete(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = JobRepository(mongo_db)
    repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    job = repo.claim_next("worker-a")
    assert job is not None
    assert repo.complete(job, "worker-b") is False


def test_dead_letter_replay(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = JobRepository(mongo_db)
    repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    job = repo.claim_next("worker-a")
    assert job is not None
    assert repo.dead_letter(job, "worker-a", "simulated failure")
    assert repo.replay(job["job_id"])
    updated = mongo_db["collection_jobs"].find_one({"job_id": job["job_id"]})
    assert updated["status"] == JobStatus.PENDING.value


def test_scheduler_pause_blocks_enqueue(mongo_db) -> None:
    run_migrations(mongo_db)
    SchedulerStateRepository(mongo_db).set_paused(True)
    _enqueue_enabled_sources(mongo_db)
    assert mongo_db["collection_jobs"].count_documents({}) == 0


def test_execute_collect_job(mongo_db, monkeypatch) -> None:
    run_migrations(mongo_db)
    from econet_worker.collectors import runner as collect_runner

    monkeypatch.setattr(
        collect_runner,
        "run_collect",
        lambda db, source_id, *, force=False, dry_run=False: None,
    )
    repo = JobRepository(mongo_db)
    repo.enqueue_collect_coalesced("eurostat-nrg_pc_205")
    job = repo.claim_next("worker-test")
    assert job is not None
    execute_job(mongo_db, job, "worker-test")
    done = mongo_db["collection_jobs"].find_one({"job_id": job["job_id"]})
    assert done["status"] == JobStatus.COMPLETED.value


def test_enqueue_idempotency_key_unique(mongo_db) -> None:
    run_migrations(mongo_db)
    repo = JobRepository(mongo_db)
    slot = datetime(2026, 11, 28, 9, 0, tzinfo=UTC)
    first = repo.enqueue_collect("eurostat-nrg_pc_205", scheduled_slot=slot)
    second = repo.enqueue_collect("eurostat-nrg_pc_205", scheduled_slot=slot)
    assert first is not None
    assert second is None