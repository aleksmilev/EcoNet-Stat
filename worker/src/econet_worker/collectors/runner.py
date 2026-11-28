from __future__ import annotations

from dataclasses import dataclass
from typing import Any

from pymongo.database import Database

from econet_worker.collectors import eurostat_jsonstat, firecrawl, gemini_extract, html_table
from econet_worker.collectors.base import CollectionResult
from econet_worker.collectors.sources import get_source_config
from econet_worker.db.repos.source_documents import SourceDocumentRepository
from econet_worker.log_util import log
from econet_worker.normalization.pipeline import ingest_candidate
from econet_worker.validation.outcomes import IngestOutcome
from econet_worker.validation.schemas import ObservationCandidate


@dataclass
class CollectSummary:
    source_id: str
    content_hash: str
    candidates: int
    validated: int
    unchanged: int
    quarantined: int


def _collect(source: dict[str, Any]) -> CollectionResult:
    adapter = source.get("adapter")
    if adapter == "eurostat_jsonstat" and source["dataset_id"] == "NRG_PC_205":
        return eurostat_jsonstat.collect_source_config(source)
    if adapter == "html_table":
        return html_table.collect_source_config(source)
    if adapter == "gemini_extract":
        return gemini_extract.collect_source_config(source)
    if adapter == "firecrawl":
        return firecrawl.collect_source_config(source)
    msg = f"no collector for adapter {adapter!r}"
    raise RuntimeError(msg)


def _parse(
    db: Database,
    result: CollectionResult,
    source: dict[str, Any],
) -> list[ObservationCandidate]:
    adapter = source.get("adapter")
    if adapter == "eurostat_jsonstat" and source["dataset_id"] == "NRG_PC_205":
        return eurostat_jsonstat.parse_nrg_pc_205(result, source)
    if adapter == "html_table":
        if source.get("gemini_fallback"):
            return gemini_extract.parse_html_with_gemini_fallback(db, result, source)
        return html_table.parse_html_table(result, source)
    if adapter == "gemini_extract":
        return gemini_extract.parse_with_workflow_a(db, result, source)
    if adapter == "firecrawl":
        return firecrawl.parse_firecrawl(result, source)
    msg = f"no parser for adapter {adapter!r}"
    raise RuntimeError(msg)


def _persist_source_document(db: Database, result: CollectionResult, source: dict[str, Any]) -> str:
    doc_id = f"{source['id']}:{result.content_hash[:16]}"
    excerpt = None
    if source.get("adapter") in {"html_table", "gemini_extract"}:
        text = result.payload.get("text") or ""
        excerpt = text[:200] if text else "html table fetch"
    else:
        values = result.payload.get("value") or {}
        if values:
            first = next(iter(values.values()))
            excerpt = f"json-stat value sample: {first}"
    repo = SourceDocumentRepository(db)
    repo.insert_metadata(
        {
            "id": doc_id,
            "source_id": source["id"],
            "dataset_id": source["dataset_id"],
            "url": result.url,
            "content_sha256": result.content_hash,
            "retrieved_at": result.retrieved_at,
            "etag": result.etag,
            "parser_version": source.get("parser_version", "1"),
            "evidence_excerpt": excerpt,
        },
    )
    return doc_id


def run_collect(
    db: Database,
    source_id: str,
    *,
    force: bool = False,
    dry_run: bool = False,
    extract_mode: bool = False,
) -> CollectSummary:
    source = get_source_config(source_id)
    coverage = source.get("coverage_status", "unverified")
    if coverage == "blocked":
        msg = f"source {source_id} is blocked"
        raise RuntimeError(msg)
    if not source.get("enabled") and not force and not extract_mode:
        msg = f"source {source_id} is disabled (use --force for verified sources)"
        raise RuntimeError(msg)
    if force and coverage != "verified" and not extract_mode:
        msg = f"--force only allowed for verified sources, not {coverage!r}"
        raise RuntimeError(msg)
    if extract_mode and source.get("adapter") not in {"gemini_extract", "html_table"}:
        msg = "extract only for gemini_extract or html_table sources"
        raise RuntimeError(msg)

    result = _collect(source)
    candidates = _parse(db, result, source)
    if dry_run:
        return CollectSummary(
            source_id=source_id,
            content_hash=result.content_hash,
            candidates=len(candidates),
            validated=0,
            unchanged=0,
            quarantined=0,
        )

    _persist_source_document(db, result, source)

    validated = unchanged = quarantined = 0
    for candidate in candidates:
        ingest = ingest_candidate(db, candidate)
        if ingest.outcome in (IngestOutcome.VALIDATED, IngestOutcome.VALIDATED_WITH_WARNING):
            validated += 1
        elif ingest.outcome == IngestOutcome.UNCHANGED:
            unchanged += 1
        elif ingest.outcome == IngestOutcome.QUARANTINED:
            quarantined += 1

    log(
        "info",
        "collect complete",
        source_id=source_id,
        content_hash=result.content_hash,
        candidates=len(candidates),
        validated=validated,
        unchanged=unchanged,
        quarantined=quarantined,
    )
    return CollectSummary(
        source_id=source_id,
        content_hash=result.content_hash,
        candidates=len(candidates),
        validated=validated,
        unchanged=unchanged,
        quarantined=quarantined,
    )