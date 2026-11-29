#!/usr/bin/env bash
# Apply schema + registries + baseline series + sector links + simulation registry + models.
# Run from repo root with Compose stack up.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

compose() {
  if docker compose version >/dev/null 2>&1; then
    docker compose "$@"
  else
    docker-compose "$@"
  fi
}

run_worker() {
  compose exec -T worker uv run python -m econet_worker "$@"
}

echo "==> init-db (schema migrations)"
run_worker init-db

echo "==> seed-registries (sectors, activities, indicators, sources)"
run_worker seed-registries

echo "==> seed-baseline (sector energy baseline series via ingest pipeline)"
run_worker seed-baseline

echo "==> seed-relationships (sector links from config/relationships/sector_links.json)"
run_worker seed-relationships

echo "==> seed-simulation (sector profiles, measured neighbour links, presets, hourly)"
run_worker seed-simulation

echo "==> seed-models"
run_worker seed-models

echo "Seed chain complete."
