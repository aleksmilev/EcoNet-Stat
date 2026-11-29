from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

import jsonschema

from econet_worker.registry.paths import config_dir, schema_dir


@dataclass
class ValidationResult:
    ok: bool = True
    errors: list[str] = field(default_factory=list)

    def fail(self, message: str) -> None:
        self.ok = False
        self.errors.append(message)


def _load_json(path: Path) -> Any:
    with path.open(encoding="utf-8") as handle:
        return json.load(handle)


def _load_schema(name: str) -> dict[str, Any]:
    schema_path = schema_dir() / name
    return _load_json(schema_path)


def _validate_schema(instance: Any, schema_name: str, result: ValidationResult, label: str) -> None:
    schema = _load_schema(schema_name)
    try:
        jsonschema.validate(instance=instance, schema=schema)
    except jsonschema.ValidationError as exc:
        result.fail(f"{label}: schema {schema_name}: {exc.message}")


def validate_registries() -> ValidationResult:
    result = ValidationResult()
    root = config_dir()

    files: dict[str, str] = {
        "sectors/presentation_sectors.json": "sectors.schema.json",
        "sectors/supporting_entities.json": "sectors.schema.json",
        "sectors/economic_activities.json": "economic_activities.schema.json",
        "sectors/sector_mappings.json": "sector_mappings.schema.json",
        "indicators/indicators.json": "indicators.schema.json",
        "indicators/units.json": "units.schema.json",
        "indicators/frequencies.json": "reference_lists.schema.json",
        "indicators/missing_reasons.json": "reference_lists.schema.json",
        "indicators/geography.json": "reference_lists.schema.json",
    }

    loaded: dict[str, Any] = {}
    for rel, schema in files.items():
        path = root / rel
        if not path.is_file():
            result.fail(f"missing config file: {rel}")
            continue
        data = _load_json(path)
        loaded[rel] = data
        _validate_schema(data, schema, result, rel)

    rel_path = root / "relationships" / "sector_links.json"
    if rel_path.is_file():
        rel_data = _load_json(rel_path)
        _validate_schema(rel_data, "relationships.schema.json", result, "relationships/sector_links.json")
        rel_ids = {r["id"] for r in rel_data.get("relationships", [])}
        for ev in rel_data.get("evidence", []):
            rid = ev.get("relationship_id")
            if rid not in rel_ids:
                result.fail(f"evidence {ev.get('id')}: unknown relationship_id {rid}")

    sources_dir = root / "sources"
    source_ids: set[str] = set()
    if sources_dir.is_dir():
        for source_path in sorted(sources_dir.glob("*.json")):
            source_doc = _load_json(source_path)
            _validate_schema(source_doc, "source.schema.json", result, source_path.name)
            sid = source_doc.get("id")
            if sid in source_ids:
                result.fail(f"duplicate source id: {sid}")
            if sid:
                source_ids.add(sid)

    presentation = loaded.get("sectors/presentation_sectors.json", {})
    supporting = loaded.get("sectors/supporting_entities.json", {})
    activities = loaded.get("sectors/economic_activities.json", {})
    mappings = loaded.get("sectors/sector_mappings.json", {})
    indicators = loaded.get("indicators/indicators.json", {})
    units = loaded.get("indicators/units.json", {})
    frequencies = loaded.get("indicators/frequencies.json", {})

    presentation_ids = {s["id"] for s in presentation.get("sectors", [])}
    supporting_ids = {s["id"] for s in supporting.get("sectors", [])}
    activity_ids = {a["id"] for a in activities.get("activities", [])}
    unit_ids = {u["id"] for u in units.get("units", [])}
    frequency_ids = {f["id"] for f in frequencies.get("frequencies", [])}

    for dup in presentation_ids & supporting_ids:
        result.fail(f"id collision presentation/supporting: {dup}")

    seen_mapping_ids: set[str] = set()
    for mapping in mappings.get("mappings", []):
        mid = mapping["id"]
        if mid in seen_mapping_ids:
            result.fail(f"duplicate mapping id: {mid}")
        seen_mapping_ids.add(mid)
        ps = mapping["presentation_sector_id"]
        ea = mapping["economic_activity_id"]
        if ps not in presentation_ids:
            result.fail(f"mapping {mid}: unknown presentation_sector_id {ps}")
        if ea not in activity_ids:
            result.fail(f"mapping {mid}: unknown economic_activity_id {ea}")

    seen_indicators: set[str] = set()
    for ind in indicators.get("indicators", []):
        iid = ind["id"]
        if iid in seen_indicators:
            result.fail(f"duplicate indicator id: {iid}")
        seen_indicators.add(iid)
        uid = ind.get("unit_id")
        if uid and uid not in unit_ids:
            result.fail(f"indicator {iid}: unknown unit_id {uid}")
        disp = ind.get("display_unit_id")
        if disp and disp not in unit_ids:
            result.fail(f"indicator {iid}: unknown display_unit_id {disp}")
        for freq in ind.get("permitted_frequencies", []):
            if freq not in frequency_ids:
                result.fail(f"indicator {iid}: unknown frequency {freq}")
        for sid in ind.get("source_ids", []):
            if sid and sid not in source_ids:
                result.fail(f"indicator {iid}: unknown source_id {sid}")

    if rel_path.is_file():
        rel_data = _load_json(rel_path)
        for rel in rel_data.get("relationships", []):
            for endpoint_name in ("source", "target"):
                ep = rel[endpoint_name]
                iid = ep["indicator_id"]
                if iid not in seen_indicators:
                    result.fail(f"relationship {rel['id']}: unknown indicator {iid}")
                eid = ep["entity_id"]
                kind = ep["entity_kind"]
                if kind == "presentation_sector" and eid not in presentation_ids:
                    result.fail(f"relationship {rel['id']}: unknown presentation sector {eid}")
                if kind == "supporting_sector" and eid not in supporting_ids:
                    result.fail(f"relationship {rel['id']}: unknown supporting sector {eid}")
                if kind == "economic_activity" and eid not in activity_ids:
                    result.fail(f"relationship {rel['id']}: unknown activity {eid}")
            for ps in rel.get("related_presentation_sector_ids", []):
                if ps not in presentation_ids:
                    result.fail(f"relationship {rel['id']}: unknown related sector {ps}")

    if len(presentation_ids) != 8:
        result.fail(f"expected 8 presentation sectors, found {len(presentation_ids)}")

    return result