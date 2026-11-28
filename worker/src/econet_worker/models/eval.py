from __future__ import annotations

import math
from typing import Any

from econet_worker.models.ast import AstValidationError, validate_ast


class EvaluationError(ValueError):
    pass


def evaluate_ast(expression: dict[str, Any], bindings: dict[str, float]) -> float:
    allowed = set(bindings)
    validate_ast(expression, allowed_vars=allowed)
    return _eval_node(expression, bindings)


def _eval_node(node: dict[str, Any], bindings: dict[str, float]) -> float:
    if "const" in node:
        return float(node["const"])
    if "var" in node:
        key = node["var"]
        if key not in bindings:
            msg = f"missing binding {key}"
            raise EvaluationError(msg)
        val = float(bindings[key])
        if not math.isfinite(val):
            msg = f"non-finite binding {key}"
            raise EvaluationError(msg)
        return val
    op = node["op"]
    args = node["args"]
    if op == "negate":
        return -_eval_node(args[0], bindings)
    values = [_eval_node(arg, bindings) for arg in args]
    if op == "add":
        return sum(values)
    if op == "subtract":
        return values[0] - sum(values[1:])
    if op == "multiply":
        out = 1.0
        for v in values:
            out *= v
        return out
    if op == "divide":
        acc = values[0]
        for v in values[1:]:
            if v == 0:
                msg = "division by zero"
                raise EvaluationError(msg)
            acc /= v
        if not math.isfinite(acc):
            msg = "non-finite divide result"
            raise EvaluationError(msg)
        return acc
    msg = f"unsupported op {op}"
    raise EvaluationError(msg)


def approx_equal(a: float, b: float, *, rtol: float = 1e-9) -> bool:
    scale = max(1.0, abs(a), abs(b))
    return abs(a - b) <= rtol * scale