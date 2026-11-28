# demo-v1 React parity Implementation Plan

> **For agentic workers:** Visual 1:1 of `demo-v1.html` in `/frontend`, with backend for health/sectors/topology evidence where APIs exist. Presentation simulation (4 sliders, pillars, annual, hourly, presets) ports from demo JS.

## Goal
React app looks and behaves like `demo-v1.html`; Mongo/API still powers sector registry and status.

## Approach
1. Port demo CSS tokens + JetBrains Mono.
2. Extract `SECTORS` / `PRESETS` / `evaluateSector` / annual helpers into `frontend/src/demo/`.
3. Rebuild shell, catalog, workspace to match HTML section order.
4. Overlay `fetchSectors` / health / topology evidence from API without LIVE/DEMO chrome.
