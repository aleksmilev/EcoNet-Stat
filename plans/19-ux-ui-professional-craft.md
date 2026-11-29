# Phase 19 — UX/UI professional craft polish

## Status
COMPLETED

## Objective
Fix every High and Mid finding from the functional walkthrough and anti-AI design audit by changing only how the app looks and feels. Simulation math, APIs, routes, and backend stay unchanged. `demo-v1.html` untouched.

## References
- /plans/00-master-project-plan.md
- /plans/01-master-project-plan.md
- /plans/08-frontend-dashboard.md
- /demo-v1.html (mandatory reference; do not modify)

## Current Repository State
React catalog + sector workspace under `/frontend`; visual language previously Inter/Jakarta, zinc cards, emerald pills, ANALYTICS/TEMA chrome.

## Dependencies
None new (Google Fonts: IBM Plex Sans + IBM Plex Mono via existing fonts.googleapis.com pattern).

## Scope
Frontend presentation only: typography, tokens, shell, catalog, workspace chrome, charts label layout, preset gallery default filter UI state, a11y labels.

## Out of Scope
Backend, workers, DB, API contracts, simulation logic, new features, Low-only polish, editing `demo-v1.html`.

## Architecture and Decisions
- Typography: IBM Plex Sans + IBM Plex Mono
- Ink-first UI; success/danger color only for transfer proof
- Flatten nested cards; fewer pills; solid header (less glass)
- Category filter labels unified with card `categoryLabel` vocabulary in UI

## Data Contracts and Database Changes
None.

## API Changes
None.

## Files to Create
- /plans/19-ux-ui-professional-craft.md

## Files to Modify
- frontend/index.html
- frontend/src/index.css
- frontend/src/components/AppShell.tsx
- frontend/src/pages/SectorCatalog.tsx
- frontend/src/pages/SectorWorkspace.tsx
- frontend/src/components/PresetGallery.tsx
- frontend/src/components/ImpactBarChart.tsx
- frontend/src/components/TopologyDiagram.tsx
- frontend/src/components/HourlyLoadChart.tsx / AnnualTrendChart.tsx (fonts as needed)
- frontend/src/lib/simFormat.ts
- frontend/src/components/SectorIcon.tsx (styling as needed)

## Implementation Tasks
- [ ] Design tokens + fonts + remove ANALYTICS/TEMA
- [ ] App shell sticky/header/breadcrumb/criteria/CTA copy
- [ ] Catalog craft (labels, search a11y, cards, tags)
- [ ] Workspace skeletons, quieter status, annual CTA, sliders a11y
- [ ] Charts/topology/table presentation
- [ ] PresetGallery workspace default filter
- [ ] Frontend verify

## Testing Strategy
`cd frontend && npm run typecheck && npm run test && npm run lint && npm run build`; visual check `/` and `/sectors/agri`.

## Acceptance Criteria
- [ ] Mid+ findings addressed in UI presentation
- [ ] No backend/API/simulation logic changes
- [ ] demo-v1.html unchanged
- [ ] Same user flows preserved
- [ ] Frontend checks pass

## Security Considerations
No new secrets; fonts from existing Google Fonts pattern only.

## Risks and Limitations
Card flattening may drift from demo-v1 density; acceptable for craft quality.

## Rollback Strategy
Revert listed frontend files.

## Implementation Summary
IBM Plex typography; removed ANALYTICS/TEMA chrome; flattened card/pill language; AppShell sticky/header legend/breadcrumb/CTA; catalog category label unify + search a11y + quieter cards; workspace skeletons + proof hierarchy + annual CTA + table scroll cue; PresetGallery workspace default filter; ImpactBarChart label placement; chart fonts updated.

## Verification Results
```bash
cd frontend && npm run typecheck && npm run test && npm run lint && npm run build
# typecheck OK; 19 tests passed; lint OK; vite build OK
```

## Final Status
COMPLETED
