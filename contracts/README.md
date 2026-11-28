# Contracts

Versioned schemas and golden fixtures shared by worker and (later) backend.

## JSON Schema (`json-schema/`)

| Schema | Config file(s) |
|---|---|
| `sectors.schema.json` | `config/sectors/presentation_sectors.json`, `supporting_entities.json` |
| `economic_activities.schema.json` | `config/sectors/economic_activities.json` |
| `sector_mappings.schema.json` | `config/sectors/sector_mappings.json` |
| `indicators.schema.json` | `config/indicators/indicators.json` |
| `units.schema.json` | `config/indicators/units.json` |
| `reference_lists.schema.json` | `frequencies.json`, `missing_reasons.json`, `geography.json` |
| `source.schema.json` | `config/sources/*.json` |

## Validation

From repo root (or set `ECONET_STAT_ROOT`):

```bash
cd worker && uv sync --locked --extra dev
uv run python -m econet_worker registry validate
```

OpenAPI and observation fixtures land in Phases 03–07.