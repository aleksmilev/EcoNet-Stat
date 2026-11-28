# demo-v1.html ↔ React frontend — parity analysis (revised)

**Reference file:** `/demo-v1.html` (updated 2026-11-29, ~3374 lines, brand **EcoNet Stat**)  
**Product UI:** `/frontend`  
**Prior analysis superseded:** earlier notes assumed an EcoNexus / 3-slider / `solveSystemOptimum` demo. That file is gone.

---

## 1. What the new demo is

| | New `demo-v1.html` | React `frontend/` today |
|--|--------------------|-------------------------|
| Brand | **EcoNet Stat** + ANALYTICS badge | EcoNet Stat wordmark only |
| Purpose | Prove **no burden-shifting** across neighbors on **3 criteria** (kWh / € / CO₂) | Browse observations + one API scenario |
| Data | Client `evaluateSector` + annual/monthly + hourly | Mongo API (seeded series) |
| Views | `#view-catalog` / `#view-workspace` | `/` · `/sectors/:id` |
| Shell | `max-w-[1360px]`, sticky `h-16` header | Same max-width, simpler header |

Tokens still match (`#f8f9fa`, zinc ink, Inter + Plus Jakarta). **JetBrains Mono + composition do not.**

---

## 2. Screen map (new demo order)

```mermaid
flowchart TB
  H[Header: brand · Сектори/Сценарии OR breadcrumb · criteria chip · Смени сектор]
  H --> C[Catalog]
  H --> W[Workspace]

  C --> CH[Hero: TEMA 7 + 8/3/12мес stats]
  C --> CF[Category chips + search]
  C --> CG[4-col sector cards]
  C --> CP[Preset gallery + pagination]

  W --> WH[Header card: status pill + annual CTA + net KPIs]
  W --> WP[3 pillar cards: energy/cost/CO2 local vs neighbors]
  W --> WA[Annual/monthly panel - collapsible]
  W --> WT[4/12 params + 8/12 topology + inspector strip]
  W --> WC[6/12 impact bars + 6/12 hourly]
  W --> WM[Metrics table kWh/€/CO2]
  W --> WPR[Presets gallery]
```

---

## 3. Gap matrix (priority for 1:1)

| Area | New demo | React today | Gap |
|------|----------|-------------|-----|
| Header | `h-16`, logo tile + ANALYTICS, dual nav, criteria chip, «Смени сектор» | Thin header + DataStatus | **High** |
| Fonts | Inter + Jakarta + **JetBrains** (`font-code`) | Inter + Jakarta only | **High** |
| Catalog hero | TEMA 7, proof copy, stats **8 / 3 / 12 мес.** | Plain H1 | **High** |
| Sector cards | Icon tile, category, N връзки, related chips, CTA «Отвори топология и 1-год. данни», lift hover | Simple card, emerald hover | **High** |
| Catalog presets | Full gallery + filters + pagination | Absent | **High** |
| Workspace header | Status pill + narrative + dark annual CTA + net KPI strip | API KPI strip only | **High** |
| Pillars | 3 cards local vs neighbors per criterion | Absent | **High** |
| Annual/monthly | Collapsible proof panel (horizon, metric, D3 trend, table) | Absent | **High** |
| Controls | **4 sliders** (energy/cost/CO₂ cut + sync), Reset only | **1** API slider | **High** |
| Topology | 820×420, flow animation, edge pills, **bottom** formula inspector, transfer legend | Static D3, side inspector | **High** |
| Charts | D3 impact w/ metric switcher + **24h hourly** | Recharts history; CSS impact; no hourly | **High** |
| Metrics table | kWh / € / CO₂ / Статус + totals | baseline/scenario/Δ | **Medium** |
| Presets | 16 trap/opt cards, pagination (both views) | Thin API template list | **High** |
| Slider CSS / card lift / flow lines | Present | Absent | **High** |
| LIVE/DEMO chrome | None | None | OK |
| Brand name | EcoNet Stat | EcoNet Stat | OK |

---

## 4. What React already shares (keep)

- `max-w-[1360px]`, canvas `#f8f9fa`, sticky header concept  
- Catalog ↔ workspace routing  
- Rough `lg:col-span-4` / `8` scenario row  
- D3 available for topology  
- Zinc + emerald accents, Bulgarian UI  
- No LIVE/DEMO toggle  

---

## 5. Hard product tensions

True pixel+behavior 1:1 needs decisions beyond CSS:

1. **4 manipulators** (energy/cost/CO₂/sync) vs API `change_pct` on one indicator.  
2. **Burden-shift pillars + annual/monthly + hourly** need simulation or presentation fixtures (DB has semi-annual observations, not hourly / neighbor Δ).  
3. **16 trap/optimum presets** vs one manufacturing evaluate template.  
4. **History Recharts** — demo has no observation history chart; 1:1 may **replace** it with demo’s analytics stack, or keep it as an extra.

Recommended default for presentation: **visual shell 1:1** (header → catalog → workspace section order), wire evaluate where it fits, and feed pillars/charts/presets from **presentation-side simulation** (ported from demo JS) or honest stubs — without LIVE/DEMO chrome.

---

## 6. Implementation order (when building)

1. **Foundation** — JetBrains Mono, `:root` vars, slider CSS, flow animations, card hover, header chrome.  
2. **Catalog** — hero, filters, rich cards, presets gallery.  
3. **Workspace shell** — header card + pillars + section order.  
4. **Controls + topology** — 4-slider panel chrome, inspector strip, flow edges.  
5. **Annual/monthly panel** — UI + D3 trend.  
6. **Impact + hourly + table** — D3 (or visual twin).  
7. **Presets** — cards + pagination (catalog + workspace).  
8. **Data wiring** — map seed/API into demo shapes or port `evaluateSector` for presentation.

---

## 7. Key anchors in new `demo-v1.html`

| Concern | Approx. lines |
|---------|----------------|
| Tokens / fonts / slider / hover | 15–122 |
| Header | 127–190 |
| Catalog | 195–271 |
| Workspace header + pillars | 279–375 |
| Annual/monthly panel | 378–473 |
| Controls + topology | 476–554 |
| Charts + table | 557–624 |
| Presets | 627–642 |
| Sector card markup (JS) | ~2098–2150 |
| Slider model (4 params) | ~2254–2352 |
