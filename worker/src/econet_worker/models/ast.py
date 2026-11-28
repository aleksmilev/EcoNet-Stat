from __future__ import annotations

import math
from typing import Any

MAX_DEPTH = 12
MAX_NODES = 64
OPS = frozenset({"add", "subtract", "multiply", "divide", "negate"})


class AstValidationError(ValueError):
    pass


def _count_nodes(node: dict[str, Any]) -> int:
    if "op" in node:
        return 1 + sum(_count_nodes(arg) for arg in node.get("args", []))
    return 1


def _depth(node: dict[str, Any], current: int = 1) -> int:
    if "op" not in node:
        return current
    if not node.get("args"):
        return current
    return max(_depth(arg, current + 1) for arg in node["args"])


def validate_ast(expression: dict[str, Any], *, allowed_vars: set[str]) -> None:
    nodes = _count_nodes(expression)
    if nodes > MAX_NODES:
        msg = f"AST exceeds node limit {MAX_NODES}"
        raise AstValidationError(msg)
    if _depth(expression) > MAX_DEPTH:
        msg = f"AST exceeds depth limit {MAX_DEPTH}"
        raise AstValidationError(msg)
    _walk(expression, allowed_vars)


def _walk(node: dict[str, Any], allowed_vars: set[str]) -> None:
    if "const" in node:
        val = node["const"]
        if not isinstance(val, (int, float)) or not math.isfinite(float(val)):
            msg = "non-finite constant"
            raise AstValidationError(msg)
        return
    if "var" in node:
        if node["var"] not in allowed_vars:
            msg = f"unknown variable {node['var']!r}"
            raise AstValidationError(msg)
        return
    op = node.get("op")
    if op not in OPS:
        msg = f"unknown operator {op!r}"
        raise AstValidationError(msg)
    args = node.get("args")
    if not isinstance(args, list):
        msg = "operator requires args list"
        raise AstValidationError(msg)
    if op == "negate":
        if len(args) != 1:
            msg = "negate requires one arg"
            raise AstValidationError(msg)
    elif len(args) < 2:
        msg = f"{op} requires at least two args"
        raise AstValidationError(msg)
    for arg in args:
        if not isinstance(arg, dict):
            msg = "arg must be object node"
            raise AstValidationError(msg)
        _walk(arg, allowed_vars)