from __future__ import annotations

import math
import statistics
from typing import Literal

Method = Literal["pearson", "spearman"]


def _pearson(xs: list[float], ys: list[float]) -> float:
    if len(xs) != len(ys) or len(xs) < 2:
        msg = "pearson requires at least two paired values"
        raise ValueError(msg)
    mx = statistics.fmean(xs)
    my = statistics.fmean(ys)
    num = sum((x - mx) * (y - my) for x, y in zip(xs, ys, strict=True))
    den_x = math.sqrt(sum((x - mx) ** 2 for x in xs))
    den_y = math.sqrt(sum((y - my) ** 2 for y in ys))
    if den_x == 0 or den_y == 0:
        msg = "undefined correlation (zero variance)"
        raise ValueError(msg)
    return num / (den_x * den_y)


def _rank(values: list[float]) -> list[float]:
    indexed = sorted(enumerate(values), key=lambda t: t[1])
    ranks = [0.0] * len(values)
    i = 0
    while i < len(indexed):
        j = i
        while j + 1 < len(indexed) and indexed[j + 1][1] == indexed[i][1]:
            j += 1
        avg_rank = (i + j) / 2.0 + 1.0
        for k in range(i, j + 1):
            ranks[indexed[k][0]] = avg_rank
        i = j + 1
    return ranks


def association_coefficient(
    xs: list[float],
    ys: list[float],
    method: Method = "pearson",
) -> float:
    if method == "pearson":
        return _pearson(xs, ys)
    rx = _rank(xs)
    ry = _rank(ys)
    return _pearson(rx, ry)