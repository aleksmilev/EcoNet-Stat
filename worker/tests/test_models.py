from __future__ import annotations

import json
from pathlib import Path

import pytest

from econet_worker.db.migrations.runner import run_migrations
from econet_worker.db.seed_relationships import seed_relationships
from econet_worker.models.ast import AstValidationError, validate_ast
from econet_worker.models.eval import EvaluationError, approx_equal, evaluate_ast
from econet_worker.models.lifecycle import activate_model_pointer, rollback_model_pointer
from econet_worker.models.seed import seed_models


def _golden() -> dict:
    from econet_worker.registry.paths import repo_root

    path = repo_root() / "contracts" / "fixtures" / "model_eval_golden.json"
    return json.loads(path.read_text(encoding="utf-8"))


def test_golden_multiply() -> None:
    g = _golden()
    out = evaluate_ast(g["expression"], g["bindings"])
    assert approx_equal(out, g["expected"])


def test_divide_by_zero() -> None:
    expr = {"op": "divide", "args": [{"const": 1}, {"const": 0}]}
    with pytest.raises(EvaluationError, match="zero"):
        evaluate_ast(expr, {})


def test_unknown_var() -> None:
    expr = {"op": "multiply", "args": [{"var": "X"}, {"const": 1}]}
    with pytest.raises(AstValidationError):
        validate_ast(expr, allowed_vars={"E"})


def test_seed_and_cas(mongo_db) -> None:
    run_migrations(mongo_db)
    seed_relationships(mongo_db)
    counts = seed_models(mongo_db)
    assert counts["models"] >= 1
    rel = mongo_db["relationships"].find_one(
        {"id": "demo_accounting_identity_note", "dataset_scope": "DEMO"},
    )
    assert rel["active_model_id"] == "demo_expenditure_identity_v1"
    assert rel["scenario_supported"] is True

    ok = activate_model_pointer(
        mongo_db,
        relationship_id="demo_accounting_identity_note",
        dataset_scope="DEMO",
        model_id="demo_expenditure_identity_v1",
        version=1,
        expected_previous="wrong",
    )
    assert ok is False

    mongo_db["relationship_models"].insert_one(
        {
            "id": "demo_expenditure_identity_v1",
            "version": 2,
            "dataset_scope": "DEMO",
            "relationship_id": "demo_accounting_identity_note",
            "status": "approved",
            "expression": {"op": "multiply", "args": [{"var": "E"}, {"var": "P"}]},
            "inputs": [{"id": "E"}, {"id": "P"}],
        },
    )
    mongo_db["relationships"].update_one(
        {"id": "demo_accounting_identity_note", "dataset_scope": "DEMO"},
        {"$set": {"active_model_id": "demo_expenditure_identity_v1", "active_model_version": 2}},
    )
    rollback_model_pointer(
        mongo_db,
        relationship_id="demo_accounting_identity_note",
        dataset_scope="DEMO",
        model_id="demo_expenditure_identity_v1",
        version=1,
    )
    rel2 = mongo_db["relationships"].find_one(
        {"id": "demo_accounting_identity_note", "dataset_scope": "DEMO"},
    )
    assert rel2["active_model_version"] == 1