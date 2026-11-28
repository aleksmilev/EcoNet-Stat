from __future__ import annotations

import os

PROMPT_VERSION = "workflow_a_v1"
SCHEMA_VERSION = "workflow_a_schema_v1"
PROMPT_VERSION_B = "workflow_b_v1"
SCHEMA_VERSION_B = "workflow_b_schema_v1"


def _env_bool(name: str, default: str = "false") -> bool:
    return os.environ.get(name, default).strip().lower() in {"1", "true", "yes"}


def gemini_config() -> dict[str, str | int | float]:
    return {
        "enabled": _env_bool("GEMINI_ENABLED"),
        "api_key": os.environ.get("GEMINI_API_KEY", "").strip(),
        "model": os.environ.get("GEMINI_EXTRACTION_MODEL", "").strip(),
        "monthly_budget_usd": float(os.environ.get("GEMINI_MONTHLY_BUDGET_USD", "0") or "0"),
        "max_requests_per_day": int(os.environ.get("GEMINI_MAX_REQUESTS_PER_DAY", "0") or "0"),
        "max_input_tokens": int(os.environ.get("GEMINI_MAX_INPUT_TOKENS", "12000") or "12000"),
        "max_output_tokens": int(os.environ.get("GEMINI_MAX_OUTPUT_TOKENS", "2048") or "2048"),
    }


def gemini_enabled() -> bool:
    cfg = gemini_config()
    if not cfg["enabled"]:
        return False
    if not cfg["api_key"] or not cfg["model"]:
        return False
    if int(cfg["max_requests_per_day"]) <= 0:
        return False
    if float(cfg["monthly_budget_usd"]) <= 0:
        return False
    return True


def gemini_disabled_reason() -> str:
    if gemini_enabled():
        return ""
    cfg = gemini_config()
    if not cfg["enabled"]:
        return "GEMINI_ENABLED is false"
    if not cfg["api_key"]:
        return "GEMINI_API_KEY missing"
    if not cfg["model"]:
        return "GEMINI_EXTRACTION_MODEL missing"
    if int(cfg["max_requests_per_day"]) <= 0:
        return "GEMINI_MAX_REQUESTS_PER_DAY is zero"
    if float(cfg["monthly_budget_usd"]) <= 0:
        return "GEMINI_MONTHLY_BUDGET_USD is zero"
    return "Gemini disabled"


def gemini_relationship_model() -> str:
    return os.environ.get("GEMINI_RELATIONSHIP_MODEL", "").strip()


def gemini_relationship_enabled() -> bool:
    if not gemini_enabled():
        return False
    return bool(gemini_relationship_model())


def gemini_relationship_disabled_reason() -> str:
    if not gemini_enabled():
        return gemini_disabled_reason()
    if not gemini_relationship_model():
        return "GEMINI_RELATIONSHIP_MODEL missing"
    return ""