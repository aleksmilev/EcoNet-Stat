#!/usr/bin/env bash
# EcoNet Stat — localhost smoke (Phase 18). Run from repo root.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

BASE="${SMOKE_BASE_URL:-http://127.0.0.1:5173}"

red() { printf '\033[31m%s\033[0m\n' "$*"; }
green() { printf '\033[32m%s\033[0m\n' "$*"; }

step() { printf '\n==> %s\n' "$1"; }

if ! command -v curl >/dev/null 2>&1; then
  red "curl is required"
  exit 1
fi

compose() {
  if [ -n "${COMPOSE_CMD:-}" ]; then
    # shellcheck disable=SC2086
    ${COMPOSE_CMD} "$@"
  elif docker compose version >/dev/null 2>&1; then
    docker compose "$@"
  elif command -v docker-compose >/dev/null 2>&1; then
    docker-compose "$@"
  else
    red "docker compose not found (set COMPOSE_CMD e.g. 'docker compose')"
    exit 1
  fi
}

step "Ensure Compose stack is up"
if ! curl -fsS "${BASE}/api/v1/health/ready" >/dev/null 2>&1; then
  green "Starting stack…"
  compose up -d
  for _ in $(seq 1 60); do
    if curl -fsS "${BASE}/api/v1/health/ready" >/dev/null 2>&1; then
      break
    fi
    sleep 2
  done
fi

step "API readiness via frontend proxy"
READY_JSON="$(curl -fsS "${BASE}/api/v1/health/ready")"
echo "$READY_JSON" | grep -q '"status":"ready"' || {
  red "health/ready did not report ready"
  exit 1
}

step "Worker health"
compose exec -T worker uv run python -m econet_worker health

step "MongoDB not published on host"
MONGO_PORT="$(compose port mongodb 27017 2>/dev/null || true)"
case "$MONGO_PORT" in
  "" | "invalid IP:0" | *":0") ;;
  *)
    red "MongoDB has a host port mapping — expected none (${MONGO_PORT})"
    exit 1
    ;;
esac
if command -v ss >/dev/null 2>&1; then
  if ss -ltn 2>/dev/null | grep -q ':27017 '; then
    red "Something is listening on 127.0.0.1:27017 on the host"
    exit 1
  fi
fi
green "No host Mongo listener (compose + ss check)"

step "DEMO simulation sectors"
SIM_SECTORS="$(curl -fsS "${BASE}/api/v1/simulation/sectors?scope=DEMO")"
echo "$SIM_SECTORS" | grep -q 'manufacturing' || {
  red "Expected DEMO simulation manufacturing sector — run ./scripts/seed-all.sh (incl. seed-simulation)"
  exit 1
}

step "DEMO simulation evaluate (manufacturing)"
SIM_EVAL_BODY='{"dataset_scope":"DEMO","sector_id":"manufacturing","params":{"energyCut":10,"costCut":0,"co2Cut":0,"sync":50}}'
SIM_EVAL="$(curl -fsS -H 'Content-Type: application/json' -d "$SIM_EVAL_BODY" "${BASE}/api/v1/simulation/evaluate")"
echo "$SIM_EVAL" | grep -q '"focal"' || {
  red "Simulation evaluate did not return focal KPIs"
  exit 1
}

step "DEMO scenario templates (legacy API)"
TEMPLATES="$(curl -fsS "${BASE}/api/v1/scenarios/templates?scope=DEMO&sector_id=manufacturing")"
echo "$TEMPLATES" | grep -q 'demo_efficiency_consumption' || {
  red "Expected DEMO manufacturing template — run seed chain (see docs/local-ops-runbook.md)"
  exit 1
}

step "DEMO scenario evaluate −10% (legacy API)"
EVAL_BODY='{"dataset_scope":"DEMO","geo":"BG","sector_id":"manufacturing","indicator_id":"electricity_consumption","baseline_period":"2025","intervention_type":"efficiency_constant_output","change_pct":-10}'
EVAL_JSON="$(curl -fsS -H 'Content-Type: application/json' -d "$EVAL_BODY" "${BASE}/api/v1/scenarios/evaluate")"
echo "$EVAL_JSON" | grep -q '"coverage_status":"SUPPORTED"' || {
  red "Scenario evaluate did not return SUPPORTED"
  exit 1
}
echo "$EVAL_JSON" | grep -q '"status":"UNKNOWN"' || {
  red "Expected UNKNOWN neighbor effect in response"
  exit 1
}

green "Smoke passed."

cat <<'EOF'

Presentation checklist (localhost):
  1. Open http://127.0.0.1:5173/ (product UI is fixed DEMO; no LIVE/DEMO toggle)
  2. Catalog → manufacturing (or a catalog preset) → workspace KPIs and topology
  3. Optional: annual panel + hourly load chart
  4. Do not open demo-v1.html as the product UI (repo reference only)

EOF