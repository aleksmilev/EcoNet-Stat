from __future__ import annotations

from enum import StrEnum


class JobStatus(StrEnum):
    PENDING = "PENDING"
    RUNNING = "RUNNING"
    RETRY_SCHEDULED = "RETRY_SCHEDULED"
    COMPLETED = "COMPLETED"
    FAILED = "FAILED"
    DEAD_LETTER = "DEAD_LETTER"
    CANCELLED = "CANCELLED"


class JobType(StrEnum):
    COLLECT_SOURCE = "COLLECT_SOURCE"


LEASE_SECONDS = 120
MAX_ATTEMPTS_DEFAULT = 3