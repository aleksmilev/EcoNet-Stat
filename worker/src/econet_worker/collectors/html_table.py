from __future__ import annotations

import hashlib
import re
from datetime import UTC, datetime
from html.parser import HTMLParser
from typing import Any, Literal

import httpx

from econet_worker.collectors.base import CollectionResult
from econet_worker.collectors.http_security import HttpSecurityError, fetch_bytes
from econet_worker.normalization.parse_number import ParseNumberError, parse_numeric_text
from econet_worker.validation.schemas import (
    ObservationCandidate,
    OriginalValueModel,
    PeriodModel,
    SourceLocatorModel,
)


class _TableParser(HTMLParser):
    def __init__(self) -> None:
        super().__init__()
        self._in_table = False
        self._in_row = False
        self._in_cell = False
        self._cell_buf: list[str] = []
        self._current_row: list[str] = []
        self._rows: list[list[str]] = []
        self._table_id: str | None = None
        self._pending_table_id: str | None = None

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        attr_map = {k: (v or "") for k, v in attrs}
        if tag == "table":
            self._pending_table_id = attr_map.get("id") or None
            self._in_table = True
            self._rows = []
        elif self._in_table and tag == "tr":
            self._in_row = True
            self._current_row = []
        elif self._in_row and tag in {"td", "th"}:
            self._in_cell = True
            self._cell_buf = []

    def handle_endtag(self, tag: str) -> None:
        if tag == "table" and self._in_table:
            if self._table_id is None:
                self._table_id = self._pending_table_id
            self._in_table = False
        elif tag == "tr" and self._in_row:
            if self._current_row:
                self._rows.append(self._current_row)
            self._in_row = False
        elif tag in {"td", "th"} and self._in_cell:
            text = "".join(self._cell_buf).strip()
            self._current_row.append(text)
            self._in_cell = False
            self._cell_buf = []

    def handle_data(self, data: str) -> None:
        if self._in_cell:
            self._cell_buf.append(data)


def _extract_text(html: str, max_chars: int = 8000) -> str:
    text = re.sub(r"<[^>]+>", " ", html)
    text = re.sub(r"\s+", " ", text).strip()
    return text[:max_chars]


def _period_from_code(code: str) -> PeriodModel:
    if "-S1" in code:
        year = int(code.split("-")[0])
        return PeriodModel(
            start=f"{year}-01-01",
            end_exclusive=f"{year}-07-01",
            frequency="semi_annual",
        )
    if "-S2" in code:
        year = int(code.split("-")[0])
        return PeriodModel(
            start=f"{year}-07-01",
            end_exclusive=f"{year + 1}-01-01",
            frequency="semi_annual",
        )
    return PeriodModel(start=code, end_exclusive=code, frequency="unknown")


def _parse_tables(html: str) -> tuple[list[list[str]], str | None]:
    parser = _TableParser()
    parser.feed(html)
    return parser._rows, parser._table_id


def _select_rows(
    rows: list[list[str]],
    *,
    table_id: str | None,
    expected_table_id: str | None,
    header_row: int,
    data_row_start: int,
) -> list[list[str]]:
    if expected_table_id and table_id and table_id != expected_table_id:
        msg = f"table id {table_id!r} does not match {expected_table_id!r}"
        raise ValueError(msg)
    if len(rows) <= data_row_start:
        msg = "table has no data rows"
        raise ValueError(msg)
    if header_row < 0 or header_row >= len(rows):
        msg = "header_row_index out of range"
        raise ValueError(msg)
    return rows[data_row_start:]


_MISSING_MARKERS = {"", "-", "n/a", "N/A", "...", ":"}


def _parse_float_or_missing(
    raw: str, locale: Literal["bg", "en"]
) -> tuple[float | None, str | None, str]:
    """Return (value, missing_reason, value_type) for one table cell.

    Missing markers map to the registered ``NOT_REPORTED`` reason (never zero).
    Numbers go through the shared locale-aware parser; a cell that cannot be
    parsed unambiguously returns ``(None, None, "reported")`` so the normalization
    pipeline re-parses the original text and quarantines it instead of guessing.
    """
    cleaned = raw.replace("\u2014", "-").replace("\u2013", "-").replace("\xa0", " ").strip()
    if cleaned in _MISSING_MARKERS:
        return None, "NOT_REPORTED", "missing"
    try:
        return parse_numeric_text(cleaned, locale), None, "reported"
    except ParseNumberError:
        return None, None, "reported"


def collect_source_config(source: dict[str, Any]) -> CollectionResult:
    try:
        content, status_code, headers = fetch_bytes(
            source["url"],
            allowed_hosts=source["allowed_hosts"],
            params=source.get("params"),
            timeout_seconds=float(source.get("timeout_seconds", 30)),
            max_bytes=int(source.get("max_bytes", 1_048_576)),
        )
    except (HttpSecurityError, httpx.HTTPError) as exc:
        msg = f"fetch failed: {exc}"
        raise RuntimeError(msg) from exc

    html = content.decode("utf-8", errors="replace")
    text = _extract_text(html)
    payload = {"html": html[:500_000], "text": text}
    raw = content
    content_hash = hashlib.sha256(raw).hexdigest()
    return CollectionResult(
        source_id=source["id"],
        url=source["url"],
        status_code=status_code,
        content_hash=content_hash,
        payload=payload,
        retrieved_at=datetime.now(UTC),
        etag=headers.get("etag"),
        response_headers=headers,
    )


def parse_html_table(
    result: CollectionResult,
    source: dict[str, Any],
) -> list[ObservationCandidate]:
    parse_cfg = source.get("html_parse") or {}
    table_id = parse_cfg.get("table_id")
    header_row = int(parse_cfg.get("header_row_index", 0))
    data_row_start = int(parse_cfg.get("data_row_start_index", 1))
    period_col = int(parse_cfg.get("period_column", 0))
    value_col = int(parse_cfg.get("value_column", 1))
    number_locale = parse_cfg.get("number_locale", "en")
    if number_locale not in {"bg", "en"}:
        msg = "invalid html_parse.number_locale"
        raise ValueError(msg)
    scope = source.get("default_dataset_scope", "DEMO")
    if scope not in {"LIVE", "DEMO"}:
        msg = "invalid default_dataset_scope"
        raise ValueError(msg)

    html = result.payload.get("html") or ""
    rows, found_id = _parse_tables(html)
    data_rows = _select_rows(
        rows,
        table_id=found_id,
        expected_table_id=table_id,
        header_row=header_row,
        data_row_start=data_row_start,
    )

    mapping = source["indicator_mappings"][0]
    retrieved = result.retrieved_at.isoformat().replace("+00:00", "Z")
    candidates: list[ObservationCandidate] = []

    for row_idx, row in enumerate(data_rows):
        if len(row) <= max(period_col, value_col):
            candidates.append(
                ObservationCandidate(
                    dataset_scope=scope,
                    activity_id=mapping.get("activity_id", "nace_rev2_C"),
                    indicator_id=mapping["indicator_id"],
                    geo=source.get("geo", "BG"),
                    period=PeriodModel(
                        start="unknown",
                        end_exclusive="unknown",
                        frequency="unknown",
                    ),
                    value=None,
                    unit=mapping.get("target_unit_id", "EUR_per_MWh"),
                    original=OriginalValueModel(),
                    value_type="missing",
                    missing_reason="UNAVAILABLE",
                    quality_flags=["html_incomplete"],
                    source_id=source["id"],
                    dataset_id=mapping.get("dataset_id", source["id"]),
                    source_document_id=f"{source['id']}:{result.content_hash[:16]}",
                    source_locator=SourceLocatorModel(
                        url=result.url,
                        cell=f"table_row_{data_row_start + row_idx}",
                    ),
                    retrieved_at=retrieved,
                ),
            )
            continue

        period = _period_from_code(row[period_col])
        value, missing_reason, value_type = _parse_float_or_missing(row[value_col], number_locale)
        flags: list[str] = []
        if value_type == "missing" and missing_reason:
            flags.append("html_missing_cell")

        candidates.append(
            ObservationCandidate(
                dataset_scope=scope,
                activity_id=mapping.get("activity_id", "nace_rev2_C"),
                indicator_id=mapping["indicator_id"],
                geo=source.get("geo", "BG"),
                period=period,
                value=value,
                unit=mapping.get("target_unit_id", "EUR_per_MWh"),
                original=OriginalValueModel(
                    value_text=row[value_col],
                    unit=mapping.get("target_unit_id"),
                ),
                number_locale=number_locale,
                value_type=value_type,
                missing_reason=missing_reason,
                quality_flags=flags,
                source_id=source["id"],
                dataset_id=mapping.get("dataset_id", source["id"]),
                source_document_id=f"{source['id']}:{result.content_hash[:16]}",
                source_locator=SourceLocatorModel(
                    url=result.url,
                    cell=f"{row[period_col]}/{row[value_col]}",
                ),
                retrieved_at=retrieved,
            ),
        )

    return candidates