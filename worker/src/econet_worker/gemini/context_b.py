from __future__ import annotations

import hashlib
import json
from typing import Any

from pymongo.database import Database

from econet_worker.db.repos.relationships import RelationshipRepository


def _canonical_hash(payload: dict[str, Any]) -> str:
    raw = json.dumps(payload, sort_keys=True, separators=(",", ":"), ensure_ascii=False)
    return hashlib.sha256(raw.encode("utf-8")).hexdigest()


def _observation_summaries(db: Database, *, activity_id: str, indicator_id: str) -> list[dict[str, Any]]:
    rows = list(
        db["observations"]
        .find(
            {
                "dataset_scope": "LIVE",
                "activity_id": activity_id,
                "indicator_id": indicator_id,
                "is_current": True,
                "publication_status": "published",
            },
            {
                "_id": 0,
                "identity_hash": 1,
                "revision": 1,
                "period": 1,
                "value": 1,
                "unit": 1,
                "missing_reason": 1,
            },
        )
        .sort("period.start", 1)
        .limit(20),
    )
    return rows


def _analysis_summaries(
    db: Database,
    *,
    entity_kind: str,
    entity_id: str,
    indicator_id: str,
) -> list[dict[str, Any]]:
    filt = {
        "dataset_scope": "LIVE",
        "$or": [
            {"series_a.entity_id": entity_id, "series_a.indicator_id": indicator_id},
            {"series_b.entity_id": entity_id, "series_b.indicator_id": indicator_id},
        ],
    }
    return list(
        db["analysis_runs"]
        .find(
            filt,
            {
                "_id": 0,
                "id": 1,
                "method": 1,
                "status": 1,
                "reasons": 1,
                "aligned_n": 1,
                "association": 1,
            },
        )
        .sort("created_at", -1)
        .limit(5),
    )


def build_live_context(db: Database, relationship_id: str) -> tuple[dict[str, Any], set[str], str]:
    repo = RelationshipRepository(db)
    rel = db["relationships"].find_one({"id": relationship_id, "dataset_scope": "LIVE"}, {"_id": 0})
    if not rel:
        msg = f"LIVE relationship {relationship_id} not found"
        raise ValueError(msg)

    evidence = repo.list_evidence(relationship_id, dataset_scope="LIVE")
    allowed_ids: set[str] = {relationship_id}
    for ev in evidence:
        allowed_ids.add(ev["id"])

    src = rel.get("source") or {}
    tgt = rel.get("target") or {}
    for ep in (src, tgt):
        allowed_ids.add(ep.get("entity_id", ""))
        allowed_ids.add(
            f"{ep.get('entity_kind')}:{ep.get('entity_id')}:{ep.get('indicator_id')}",
        )
    for eid in rel.get("evidence_ids", []) or []:
        allowed_ids.add(str(eid))

    obs_a = _observation_summaries(db, activity_id=src["entity_id"], indicator_id=src["indicator_id"])
    obs_b = _observation_summaries(db, activity_id=tgt["entity_id"], indicator_id=tgt["indicator_id"])

    stats_a = _analysis_summaries(
        db,
        entity_kind=src.get("entity_kind", ""),
        entity_id=src["entity_id"],
        indicator_id=src["indicator_id"],
    )
    stats_b = _analysis_summaries(
        db,
        entity_kind=tgt.get("entity_kind", ""),
        entity_id=tgt["entity_id"],
        indicator_id=tgt["indicator_id"],
    )

    manifest: dict[str, Any] = {
        "dataset_scope": "LIVE",
        "relationship_id": relationship_id,
        "relationship": {
            "id": rel["id"],
            "type": rel.get("type"),
            "status": rel.get("status"),
            "scenario_supported": rel.get("scenario_supported"),
        },
        "evidence_ids": [e["id"] for e in evidence],
        "evidence_excerpts": [
            {"id": e["id"], "stance": e.get("stance"), "excerpt_en": (e.get("excerpt_en") or "")[:500]}
            for e in evidence
        ],
        "observations_summary": {"source": obs_a, "target": obs_b},
        "analysis_runs_summary": {"source": stats_a, "target": stats_b},
    }
    context_hash = _canonical_hash(manifest)
    manifest["context_hash"] = context_hash
    return manifest, allowed_ids, context_hash


def context_already_processed(db: Database, context_hash: str) -> dict[str, Any] | None:
    hit = db["model_proposals"].find_one(
        {"context_hash": context_hash, "dataset_scope": "LIVE"},
        sort=[("created_at", -1)],
    )
    if hit:
        return hit
    run = db["ai_runs"].find_one({"context_hash": context_hash, "workflow": "relationship_b", "status": "ok"})
    if run:
        return {"skipped": True, "context_hash": context_hash, "prior_run_id": run.get("run_id")}
    return None