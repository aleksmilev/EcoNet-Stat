from __future__ import annotations

import json
from pathlib import Path

from pymongo.database import Database

from econet_worker.log_util import log
from econet_worker.normalization.pipeline import ingest_candidate
from econet_worker.registry.paths import repo_root
from econet_worker.validation.outcomes import IngestOutcome
from econet_worker.validation.schemas import ObservationCandidate


def _fixtures_dir() -> Path:
    return repo_root() / "contracts" / "fixtures"


def _load_demo_candidates() -> list[ObservationCandidate]:
    directory = _fixtures_dir()
    paths = sorted(directory.glob("candidate_demo_*.json"))
    candidates: list[ObservationCandidate] = []
    for path in paths:
        raw = json.loads(path.read_text(encoding="utf-8"))
        if raw.get("dataset_scope") != "DEMO":
            msg = f"{path.name} must use dataset_scope DEMO"
            raise ValueError(msg)
        candidates.append(ObservationCandidate.model_validate(raw))
    return candidates


def seed_demo_observations(db: Database) -> dict[str, int]:
    counts = {"ingested": 0, "unchanged": 0, "quarantined": 0}
    for candidate in _load_demo_candidates():
        result = ingest_candidate(db, candidate)
        if result.outcome in (IngestOutcome.VALIDATED, IngestOutcome.VALIDATED_WITH_WARNING):
            counts["ingested"] += 1
        elif result.outcome == IngestOutcome.UNCHANGED:
            counts["unchanged"] += 1
        elif result.outcome == IngestOutcome.QUARANTINED:
            counts["quarantined"] += 1
    log("info", "seed-demo complete", **counts)
    return counts