# BG sector energy baselines

Baseline series for EcoNet-Stat, grounded in NSI 2024 electricity disaggregations and Eurostat `nrg_pc_205` (BG, `MWH20-499`, `I_TAX`).

## Price path (EUR/MWh, all taxes)

| Period | EUR/MWh | Period | EUR/MWh |
|--------|--------:|--------|--------:|
| 2020-H1 | 111.7 | 2023-H1 | 198.9 |
| 2020-H2 | 115.0 | 2023-H2 | 175.9 |
| 2021-H1 | 122.2 | 2024-H1 | 150.0 |
| 2021-H2 | 185.3 | 2024-H2 | 169.9 |
| 2022-H1 | 216.5 | 2025-H1 | 166.7 |
| 2022-H2 | 243.1 | 2025-H2 | 180.9 |

Source: Eurostat `nrg_pc_205` band IB / `I_TAX` (EcoNet LIVE slice). 2022 peak reflects the energy crisis; retail bills rose less than wholesale IBEX because of state compensation (~BGN 250/MWh ceiling).

## Sector electricity ranks (national 2024 → site scale 1/1000)

| Sector | NACE proxy | National GWh | Semi-annual MWh (site scale) |
|--------|------------|-------------:|---------------------:|
| manufacturing | C | ~7,663 | ~3,830 |
| retail | G47 | ~1,415 | ~707 |
| hospitality | I55 + Q86 | ~897 | ~351 + ~98 |
| buildings | O | ~509 | ~255 |
| logistics | H52 | ~498 | ~249 |
| transport | H49 + H53 | ~396 | ~195 + ~4 |
| agri | A | ~315 | ~158 |
| construction | F | ~216 | ~108 |

Sources: NSI industry/services disaggregated electricity 2024; energy-balance electricity for agri/transport.

## How the application uses this

- Values are **site-scaled** (national ÷ 1000 ÷ 2); relative ranks match official orders of magnitude.
- Mild year factors (COVID dip, 2022 stress, 2024–25 recovery) and seasonal skew for agri/hospitality.
- `energy_expenditure ≈ electricity_consumption × electricity_price` stored as published observations; manufacturing retains the scenario accounting identity.
- All candidates go through `ingest_candidate` via `seed-baseline` (same pipeline as the Eurostat collectors).

Research notes: `research_notes/BG sector energy baselines/`. Sector links: `research_notes/sector-links/README.md`.
