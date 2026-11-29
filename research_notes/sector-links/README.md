# Sector links — derivation from Eurostat statistics (BG)

The previous neighbour registry gave every sector exactly three links. That shape came
from the `demo-v1.html` layout, not from the economy. This note documents how the links
are now derived, what the data shows, and how it compares with the old registry.

- Generator: [`scripts/derive_sector_links.py`](../../scripts/derive_sector_links.py) (stdlib only, reproducible)
- Raw snapshots: [`raw/`](raw/) (Eurostat JSON-stat, fetched 2026-11-29; `--fetch` refreshes them)
- Machine-readable evidence per link: [`linkage_evidence.json`](linkage_evidence.json)
- Outputs: `config/simulation/neighbor_effects.json`, `config/relationships/sector_links.json` (`io_*`, `phys_*`),
  `config/simulation/sector_profiles.json` (`connected_labels`, `default_focus`)

## Data

| Dataset | What it gives | Period used |
|---|---|---|
| `naio_10_cp16` — use table at basic prices, BG, MIO_EUR, domestic + imports | Who buys what from whom (121 industries × 120 products) | 2020, 2021, 2022 (2022 is the latest year published for BG; 2023 returns no values) |
| `env_ac_pefasu` — physical energy flow accounts, use | Energy mix per NACE (electricity, heat, diesel, gas) | 2023 |
| `env_ac_ainah_r2` — air emissions accounts, CO₂ | CO₂ per NACE, for intensity | 2024 |
| `sts_inpr_m`, `sts_copr_m`, `sts_trtu_m` — monthly short-term statistics | Recent activity of manufacturing, construction and retail | 2025-11 … 2026-09 |

## Selection rules

**Rule A: monetary linkage.** For each sub-industry of a focal sector (hotels I55 and hospitals Q86 separately, administration O and education P separately, land transport H49 and courier H53 separately):

- upstream share = purchases of the counterpart's products ÷ the sub-industry's intermediate consumption
- downstream share = the counterpart's purchases of the sub-industry's products ÷ total use of those products

A link qualifies when the 2020–2022 mean is **≥ 3 %** and the 2022 value is **≥ 2 %** in either direction, so a one-year spike is not enough.

**Rule B: physical energy dependence.** Electricity + derived heat **≥ 30 %** of the sector's energy use gives a grid link. Diesel + heating gas-oil **≥ 50 %** gives a fuel-supply link. Money understates energy links (electricity is about 2 % of warehousing purchases but 66 % of its energy use), so a rule-B link's weight is at least 10 % of its physical share.

**Documented exclusions**

- Pharmaceuticals (C21) qualify for hospitals (22.2 % mean, 18.5 % in 2022) and administration (4.9 %, 4.6 %). They are excluded because energy savings in those sectors cannot shift energy, cost or CO₂ onto medicine suppliers.
- Mining (B) for transport qualifies only through H49 *pipeline* transport buying natural gas (1 % → 19 % between 2020 and 2022). That flow belongs to gas transmission, not to the urban electric and courier fleet.

**Coefficients.** The scenario engine's spill and benefit values are allocated from the sector's base metrics in proportion to link weight. The energy and CO₂ allocations are tilted by the counterpart's intensity (√ of intensity ÷ the sector's median). Total coupling grows with the sum of the link weights, `clamp(0.55 + 0.5 Σw, 0.6, 1.25)`. Benefit = 22 % of spill, which was the mean ratio in the old registry. The engine formulas are unchanged, and every trap/optimised preset keeps its labelled outcome (checked by the generator and the golden tests).

## Result: 44 links, 4–8 per sector

| Sector | Links | Counterparts (rank: share, basis) |
|---|---:|---|
| Logistics (H52) | 8 | wholesale 33.5 % ↓, land transport 33.5 % ↑, retail 16.0 % ↓, grid (66 % of energy), plastics/packaging 4.5 % ↑, construction 3.9 % ↑, real estate 3.6 % ↑, metals 3.5 % ↓ |
| Transport (H49+H53) | 7 | vehicles 17.4 % ↑, fuels 17.0 % ↑ (82 % diesel), construction 11.1 % ↑, warehousing 11.0 % ↓, wholesale 9.2 % ↓, grid 6.5 % ↑, retail 2.3 % ↓ (H53: 4.7 %) |
| Agriculture (A01) | 6 | chemicals 22.4 % ↑, food processing 21.0 % ↓, fuels (66 % diesel), plastics 4.1 % ↑, wholesale 3.5 % ↓, land rent 3.2 % ↑ |
| Public buildings (O+P) | 5 | construction 28.3 % ↑, grid 7.6 % ↑ (54 % electricity + heat), fuels 4.7 % ↑, paper 3.1 % ↑ (P: 6.2 %), food 2.8 % ↑ (P: 7.6 %) |
| Construction (F) | 5 | cement/concrete/ceramics 12.8 % ↑, metals 7.1 % ↑, public clients 5.2 % ↓, machinery 4.7 % ↑, land transport 4.4 % ↓ |
| Hotels / hospitals (I55+Q86) | 5 | grid 6.5 % ↑ (I55 2022: 23.5 %), food 3.5 % ↑ (I55: 13.3 %), land transport 2.5 % ↑, construction 2.1 % ↑, warehousing 2.0 % ↑ |
| Retail (G47) | 4 | warehousing 22.1 % ↑, real estate 10.5 % ↑, grid 6.6 % ↑ (62 % electricity), land transport 5.2 % ↑ |
| Manufacturing (C) | 4 | mining 13.9 % ↑, agriculture 6.6 % ↑, grid 6.0 % ↑, construction 3.3 % ↓ |

↑ = the sector buys from the counterpart; ↓ = the counterpart buys from the sector. Shares are 2020–2022 means at sector level; sub-industry figures are in the evidence file.

## Comparison with the old registry

13 of the 24 old links are confirmed, 11 are not.

| Sector | Confirmed | Not confirmed (measured share) |
|---|---|---|
| Agriculture | — | grid 2.1 %, cold storage 2.5 %, refrigerated transport 0.6 % |
| Logistics | grid, retail, transport | — |
| Public buildings | grid, construction/maintenance | education & municipal services (part of the sector itself) |
| Construction | building materials, heavy transport | recycling & landfill 0.1 % |
| Hotels / hospitals | textile / transport logistics | water utilities 0.3 %, chemicals 1.2 % |
| Retail | grid / HVAC, urban logistics | bio-waste & landfill 0.2 % |
| Transport | grid, courier hubs (warehousing) | "urban mobility & traffic" (not an industry) |
| Manufacturing | grid | warehouse buffers 1.3 %, retail distribution 0.4 % |

The largest real links were missing from the old registry: chemicals and food processing for agriculture, wholesale for logistics, mining for manufacturing, vehicles and fuels for transport, metals for construction, and real estate (rent) for retail.

## Recent activity (2025-11 … 2026-09, index 2021 = 100)

| Sector | Mean index | Prior 12 months | Change |
|---|---:|---:|---:|
| Construction (F) | 114.6 | 109.3 | +4.9 % |
| Retail (G47, volume) | 127.4 | 119.4 | +6.7 % |
| Manufacturing (C) | 99.2 | 102.2 | −3.0 % |

The BG refinery series (C19) stops at 2025-11. Fuel-supply links stay valid because fuels are also imported; the use table counts imports. Monthly correlations between linked industries over these 11 months were checked and are not used. With n = 11 the coefficients are dominated by noise (|r| < 0.5 for most structural pairs), so they neither confirm nor reject a link.

## Limitations

- Input–output shares are structural (2020–2022) monetary flows at basic prices. They are not causal elasticities.
- Sector boundaries follow NACE. "Hotels, hospitals and laundries" maps to I55 + Q86, and laundries (S96) are not separable.
- Intensities mix years (PEFA 2023, CO₂ 2024, output 2022); only their relative size is used.
