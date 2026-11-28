from __future__ import annotations

from datetime import UTC, datetime

from pymongo import ReturnDocument
from pymongo.database import Database

from econet_worker.gemini.config import gemini_config

ESTIMATED_USD_PER_REQUEST = 0.002


class BudgetExceededError(RuntimeError):
    pass


def _day_start() -> datetime:
    now = datetime.now(UTC)
    return now.replace(hour=0, minute=0, second=0, microsecond=0)


def assert_budget_available(db: Database) -> None:
    """Reserve one billable daily slot atomically, then check monthly USD spend."""
    cfg = gemini_config()
    max_req = int(cfg["max_requests_per_day"])
    budget = float(cfg["monthly_budget_usd"])
    day_id = _day_start().strftime("%Y-%m-%d")

    db["ai_budget_daily"].update_one(
        {"_id": day_id},
        {"$setOnInsert": {"count": 0, "created_at": datetime.now(UTC)}},
        upsert=True,
    )
    reserved = db["ai_budget_daily"].find_one_and_update(
        {"_id": day_id, "count": {"$lt": max_req}},
        {"$inc": {"count": 1}},
        return_document=ReturnDocument.AFTER,
    )
    if reserved is None:
        msg = f"daily Gemini request cap reached ({max_req})"
        raise BudgetExceededError(msg)

    coll = db["ai_runs"]
    month_start = datetime.now(UTC).replace(day=1, hour=0, minute=0, second=0, microsecond=0)
    pipeline = [
        {
            "$match": {
                "created_at": {"$gte": month_start},
                "estimated_cost_usd": {"$gt": 0},
            },
        },
        {"$group": {"_id": None, "total": {"$sum": "$estimated_cost_usd"}}},
    ]
    rows = list(coll.aggregate(pipeline))
    spent = float(rows[0]["total"]) if rows else 0.0
    if spent + ESTIMATED_USD_PER_REQUEST > budget:
        db["ai_budget_daily"].update_one({"_id": day_id}, {"$inc": {"count": -1}})
        msg = f"monthly Gemini budget exceeded ({budget} USD)"
        raise BudgetExceededError(msg)


def record_ai_run(
    db: Database,
    *,
    run_id: str,
    source_id: str,
    model: str,
    prompt_version: str,
    schema_version: str,
    context_hash: str,
    status: str,
    observation_count: int,
    input_tokens: int | None = None,
    output_tokens: int | None = None,
    estimated_cost_usd: float = ESTIMATED_USD_PER_REQUEST,
    detail: str | None = None,
    workflow: str = "extraction_a",
) -> None:
    db["ai_runs"].insert_one(
        {
            "run_id": run_id,
            "source_id": source_id,
            "workflow": workflow,
            "model": model,
            "prompt_version": prompt_version,
            "schema_version": schema_version,
            "context_hash": context_hash,
            "status": status,
            "observation_count": observation_count,
            "input_tokens": input_tokens,
            "output_tokens": output_tokens,
            "estimated_cost_usd": estimated_cost_usd,
            "detail": detail,
            "created_at": datetime.now(UTC),
        },
    )
