from __future__ import annotations

import os
import socket
import time

from pymongo.database import Database

from econet_worker.jobs.executor import execute_job
from econet_worker.jobs.repository import JobRepository
from econet_worker.log_util import log


def worker_id() -> str:
    host = socket.gethostname()
    pid = os.getpid()
    return f"{host}:{pid}"


def run_claim_loop(db: Database, *, poll_seconds: float = 2.0) -> None:
    wid = worker_id()
    repo = JobRepository(db)
    log("info", "claim loop started", worker=wid)
    while True:
        job = repo.claim_next(wid)
        if job:
            execute_job(db, job, wid)
        else:
            time.sleep(poll_seconds)