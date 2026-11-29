# BG DEMO sector energy baselines (electricity consumption & non-household prices)

## Typical order-of-magnitude annual or semi-annual electricity consumption (MWh) for BG sectors or shares of total industry/services electricity

### Takeaway
Bulgaria’s 2024 official NSI disaggregations give hard GWh totals for most EcoNet DEMO NACE proxies (industry ~9.06 TWh electricity; services ~8.56 TWh). Manufacturing (Section C) dominates at ~7.66 TWh; retail (G47), hotels (I55), warehousing (H52), and public admin (O) are mid-tier service loads; construction, agriculture electricity, and courier electricity are an order of magnitude smaller.

### Cited Findings
- **Industry sector electricity (2024):** 9,063.236 GWh total; electricity was **30.03%** of industry final energy (108,646.899 TJ). — [NSI Industry disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1343); [NSI press note](https://www.nsi.bg/en/announcement/energy-consumption-in-industry-sector-disaggregated-data-9054)
- **Construction (NACE F) electricity (2024):** **215.528 GWh**. — [NSI Industry disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1343)
- **Mining & quarrying (Section B) electricity (2024):** 1,184.613 GWh (not a DEMO sector, but needed to residualise manufacturing). — [NSI Industry disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1343)
- **Manufacturing (Section C) electricity (2024), residual:** Industry − Mining − Construction = 9,063.236 − 1,184.613 − 215.528 = **7,663.095 GWh**. Cross-check sum of published C divisions (food 1,225.801; textiles 217.762; wood 272.505; paper/print 214.411; chemicals/pharma 1,411.435; non-metallic minerals 916.363; basic metals 1,654.689; fabricated metals/electronics/machinery 867.401; vehicles 158.677; rubber/plastics/furniture/other 724.051) = **7,663.095 GWh**. — [NSI Industry disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1343)
- **Services sector electricity (2024):** **8,562.378 GWh** total. — [NSI Services disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1341)
- **Retail (G47) electricity (2024):** **1,414.940 GWh** (largest single services electricity line; refrigeration/HVAC-heavy). Wholesale G46 = 580.009 GWh; full Section G = 2,089.598 GWh. — [NSI Services disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1341)
- **Logistics / cold warehousing proxy (H52 Warehousing and support activities for transportation) electricity (2024):** **498.134 GWh**. — [NSI Services disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1341)
- **Courier (H53) electricity (2024):** **7.065 GWh** (tiny vs H52; mostly non-electric energy elsewhere). — [NSI Services disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1341)
- **Hotels / accommodation (I55) electricity (2024):** **701.349 GWh**; food services I56 = 480.924 GWh; Section I total = 1,182.273 GWh. — [NSI Services disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1341)
- **Hospitals (Q86.1 Hospital activities) electricity (2024):** **195.573 GWh**; full Section Q = 270.005 GWh. — [NSI Services disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1341)
- **Public buildings / institutions proxy (O Public administration and defence) electricity (2024):** **509.051 GWh**. Education (P) = 237.867 GWh. — [NSI Services disaggregated 2024](https://www.nsi.bg/en/statistical-data/424/1341)
- **Energy-balance electricity by macro sector (2024, thousand toe):** Industry **779.298**; Commercial & public services **736.232**; Transport **40.613** (of which Rail **33.451**, Road **6.139**, Pipeline **1.023**); Agriculture & forestry **27.120**. — [NSI Overall energy balance 2024](https://www.nsi.bg/en/statistical-data/77/281)
- **Converted energy-balance electricity (×11.63 GWh/ktoe):** Agriculture ≈ **315 GWh**; Transport ≈ **472 GWh** (rail ≈ **389 GWh**, road electric ≈ **71 GWh**); Industry ≈ **9,063 GWh**; Commercial & public services ≈ **8,562 GWh** — consistent with NSI disaggregations. — [NSI Overall energy balance 2024](https://www.nsi.bg/en/statistical-data/77/281)
- **Final energy (all fuels) agriculture & forestry (2024):** 190.017 ktoe — electricity is a minority of agri energy (oil/diesel dominate). — [NSI Final energy consumption by sectors](https://www.nsi.bg/en/statistical-data/77/278)
- **NSI methodology note:** Services energy survey explicitly includes Divisions 52, 53, 55, Sections O/P/Q and Group 86.1; agricultural activities are **not** included in the services survey. — [NSI Services methodology PDF](https://www.nsi.bg/sites/default/files/files/metadata/Energy-6.3_Methodology_EN.pdf)

### Inferences
- **National annual electricity baselines (2024) mapped to DEMO sectors** (use as order-of-magnitude anchors; values are national totals, not site portfolios):

| DEMO sector | NACE proxy | Annual electricity (GWh ≈ 000 MWh) | Share of industry+services electricity (~17.6 TWh) |
|---|---|---|---|
| manufacturing | C (residual) | **~7,663** | ~43% |
| retail | G47 | **~1,415** | ~8% |
| hospitality | I55 + Q86.1 | **~897** (701 + 196) | ~5% |
| buildings | O84 | **~509** | ~3% |
| logistics | H52 | **~498** | ~3% |
| transport | Rail/H49 electric + H53 | **~396** (389 + 7) | ~2% |
| agri | A (energy balance) | **~315** | ~2% |
| construction | F | **~216** | ~1% |

- **Semi-annual national halves (presentation default):** assume ~50/50 split of annual totals unless a seasonal story is needed (hospitality/agri irrigation may skew H2 vs H1; no BG semi-annual NACE electricity series found).
- **Presentation-scale DEMO portfolios (recommended):** scale national annual by **1/1000**, then split into semi-annual halves (÷2). Yields band-IC-like portfolio sizes (hundreds–thousands MWh/H) while preserving relative magnitudes:

| DEMO sector | Annual DEMO MWh (1/1000 nat.) | Semi-annual DEMO MWh |
|---|---|---|
| manufacturing | ~7,663 | **~3,830** |
| retail | ~1,415 | **~707** |
| hospitality | ~897 | **~448** |
| buildings | ~509 | **~255** |
| logistics | ~498 | **~249** |
| transport | ~396 | **~198** |
| agri | ~315 | **~158** |
| construction | ~216 | **~108** |

- Alternative scale **1/500** doubles all DEMO MWh if charts need larger absolute spend; do **not** change relative ranks.

### Gaps
- No public NSI/Eurostat **semi-annual** electricity consumption by NACE for BG 2020–2025; only annual disaggregations (latest published year in sources above: **2024**).
- Multi-year (2020–2023) NACE electricity tables were not fetched cell-by-cell; 2023 industry press note only gives total energy TJ (−9.2% YoY to 102,775 TJ) and electricity share 31.92%, not GWh by division. — [NSI 2023 industry announcement](https://www.nsi.bg/en/announcement/energy-consumption-in-industry-sector-for-2023-disaggregated-data-8512)
- Exact **irrigation-only** electricity within NACE A is not published; agri electricity (~315 GWh) mixes irrigation, livestock buildings, processing on-farm, etc.
- **H49 land transport** electricity is not a services NACE line; rail/road electric from the energy balance is the best national proxy for “urban electric + rail.”
- Cold-warehouse intensity **within** H52 (share of refrigerated m³) is not published; H52 total electricity is the best official proxy.

---

## Non-household electricity price path 2020–2025 (energy crisis spike 2022)

### Takeaway
Eurostat `nrg_pc_205` band IC (500–1,999 MWh/year) for Bulgaria shows a clear crisis path: stable ~80–100 EUR/MWh into early 2021, a sharp lift in 2021-H2, peak retail-facing levels through 2022, then a stepwise decline into 2024 with a mild rebound into 2025. Wholesale IBEX day-ahead averaged ~€262/MWh in 2022 (August ~€433), while a state compensation scheme capped effective business exposure near **BGN 250/MWh (~€128/MWh)** for much of 2022 — which is why Eurostat X_VAT retail prices rose far less than wholesale peaks.

### Cited Findings
- **Eurostat series definition:** Non-household electricity prices, bi-annual, band IC 500–1,999 MWh/year (`nrg_pc_205`). Standard Statistics Explained comparison uses prices **excluding VAT and other recoverable taxes**. — [Eurostat Electricity price statistics](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics); [DBnomics nrg_pc_205](https://db.nomics.world/Eurostat/nrg_pc_205)
- **BG band IC, X_VAT (excl. VAT & recoverable taxes), EUR/kWh → EUR/MWh** (primary DEMO price path):

| Period | EUR/kWh | **EUR/MWh** |
|---|---:|---:|
| 2020-S1 | 0.0816 | **81.6** |
| 2020-S2 | 0.0843 | **84.3** |
| 2021-S1 | 0.0962 | **96.2** |
| 2021-S2 | 0.1564 | **156.4** |
| 2022-S1 | 0.1736 | **173.6** |
| 2022-S2 | 0.1794 | **179.4** |
| 2023-S1 | 0.1492 | **149.2** |
| 2023-S2 | 0.1362 | **136.2** |
| 2024-S1 | 0.1136 | **113.6** |
| 2024-S2 | 0.1322 | **132.2** |
| 2025-S1 | 0.1271 | **127.1** |

  — [DBnomics API X_VAT BG band IC](https://api.db.nomics.world/v22/series/Eurostat/nrg_pc_205/S.6000.MWH500-1999.KWH.X_VAT.EUR.BG?observations=1)
- **Same band, I_TAX (all taxes included), EUR/MWh:** 2020-S1 **97.9**; 2020-S2 **101.1**; 2021-S1 **115.5**; 2021-S2 **187.6**; 2022-S1 **208.4**; 2022-S2 **215.2** (series max); 2023-S1 **179.1**; 2023-S2 **163.4**; 2024-S1 **136.3**; 2024-S2 **158.7**; 2025-S1 **152.6**. — [DBnomics API I_TAX BG band IC](https://api.db.nomics.world/v22/series/Eurostat/nrg_pc_205/S.6000.MWH500-1999.KWH.I_TAX.EUR.BG?observations=1)
- **Same band, X_TAX (energy + network only, excl. all taxes), EUR/MWh:** 2021-S2 **176.1**; 2022-S1 **237.2**; 2022-S2 **348.1** (wholesale-linked peak); then 2023-S1 **160.1** … 2025-S1 **145.3**. Shows the raw energy-component shock more clearly than X_VAT. — [DBnomics API X_TAX BG band IC](https://api.db.nomics.world/v22/series/Eurostat/nrg_pc_205/S.6000.MWH500-1999.KWH.X_TAX.EUR.BG?observations=1)
- **Annual averages (Apiar / Eurostat industrial, EUR/kWh incl. taxes):** 2020 **0.100** (100 EUR/MWh); 2021 **0.152**; 2022 **0.212** (peak year); 2023 **0.171**; 2024 **0.148**; 2025 **0.161**. — [Apiar Bulgaria Industrial Electricity Price](https://apiardata.com/statistics/bg-electricity-price-industry/)
- **Wholesale IBEX day-ahead 2022:** year average **€262.30/MWh**; cheapest month April **€176.05**; most expensive August **€433.16**. — [euenergy.live Bulgaria 2022](https://euenergy.live/bulgaria/2022)
- **IBEX August 2022 traded volume / price:** 2,349,406 MWh day-ahead; average baseload **€432.85/MWh** (+33.9% vs July). — [Serbia SEE Energy / IBEX Aug 2022](https://serbia-energy.eu/bulgaria-a-total-of-2349406-mwh-of-electricity-was-traded-on-the-day-ahead-market-of-the-ibex-in-august/)
- **Session extreme (29 Aug 2022):** day-ahead average reported near **€697/MWh** (~1,365 BGN/MWh). — [Economic.bg](https://www.economic.bg/bg/a/view/tokyt-za-bylgarskija-biznes-skacha-do-shokovite-1400-lv-za-megavatchas)
- **Academic note:** 2022 BG day-ahead record cited as **936.33 EUR/MWh** (late August); 2023 first-nine-months average **106.14 EUR/MWh**. — [Zahariev 2023 / Bulgarian Portal for Open Science](http://hdl.handle.net/10610/4872)
- **State compensation (2022):** Non-household customers compensated for the difference between IBEX monthly average baseload and a ceiling of **BGN 250/MWh** (~€128/MWh at typical 1.9558 BGN/EUR); ~633,000 non-household users; scheme extended through end-2022. — [IEA policy: Extension of electricity price ceiling BGN 250/MWh](https://www.iea.org/policies/17372-extension-of-electricity-price-ceiling-of-bgn-250mwh); [Bulgarian National Assembly news 30 Jun 2022](https://www.parliament.bg/en/news/ID/5525); [ENERGO-PRO customer note](https://www.energo-pro.bg/en/novini/energo-pro-otrazyava-drzhavnite-kompensacii-za-biznes-klientite-vv-fakturite-za-mesec-noemvri)
- **NSI Infostat** also publishes the same non-household bands semi-annually through **2025H2** (EUR/kWh and BGN/kWh). — [NSI Infostat electricity prices non-household](https://www.nsi.bg/en/infostat/526)

### Inferences
- **Recommended DEMO price series:** Eurostat band IC **X_VAT EUR/MWh** (table above) — matches “what a medium non-household customer effectively pays” after recoverable VAT, and is the Eurostat headline definition.
- **Crisis narrative for slides:** 2020 baseline ~**80–85 EUR/MWh** → 2021-H2 jump to ~**156** → 2022 plateau ~**174–179** (retail, after policy) while wholesale briefly exceeded **400–700+ EUR/MWh** → 2023–2024 normalisation toward **110–150** → 2025-H1 ~**127**.
- **Why retail ≠ wholesale in 2022:** Compensation toward BGN 250/MWh pulled effective business bills far below IBEX spikes; Eurostat X_VAT therefore shows a ~2× rise from 2020, not a 5× wholesale spike. X_TAX (348 EUR/MWh in 2022-S2) better illustrates the pre-levy energy shock.
- **2025-H2 placeholder for DEMO (not official):** If a complete 2020-H1…2025-H2 grid is required before Eurostat publishes 2025-S2, a presentation placeholder of **~130–140 EUR/MWh X_VAT** is consistent with Apiar’s 2025 annual I_TAX average (0.161) lying above 2025-S1 I_TAX (0.153). **Label as estimate.**

### Gaps
- **2025-S2** not present in the DBnomics extract (series ends **2025-S1**, dataset updated 2025-10-22). NSI Infostat lists 2025H2 as a filter option, but live cell values were not retrieved in this pass.
- Band IC is a **medium** consumer band; very large industrials (bands IE–IG) pay lower unit prices — manufacturing DEMO spend using band IC is slightly conservative/high.
- Compensation schemes after 2022 (if any) and exact pass-through into Eurostat tax components were not fully mapped semester-by-semester beyond the IEA 2022 ceiling note.

---

## Relative intensity ranking across the 8 sectors (who uses more)

### Takeaway
On national electricity volume, **manufacturing ≫ retail > hospitality (hotels+hospitals) > buildings (public admin) ≈ logistics (warehousing) > transport (rail/urban electric+courier) > agri > construction**. Intensity ranking for DEMO charts should follow this order; “hospitality” ranks high among services because hotels alone exceed public admin, and adding hospitals reinforces that.

### Cited Findings
- Manufacturing residual **~7,663 GWh** vs retail **1,415 GWh** vs hotels **701 GWh** vs public admin **509 GWh** vs warehousing **498 GWh** vs construction **216 GWh** (all 2024 NSI). — [NSI Industry](https://www.nsi.bg/en/statistical-data/424/1343); [NSI Services](https://www.nsi.bg/en/statistical-data/424/1341)
- Agri electricity **~315 GWh** and transport electricity **~472 GWh** (rail-heavy) from the 2024 energy balance. — [NSI Overall energy balance](https://www.nsi.bg/en/statistical-data/77/281)
- Within services, trade (G) and accommodation (I) are among the largest **all-energy** consumers (G 23.95% and I 19.64% of services TJ in 2024), supporting high electricity ranks for retail and hospitality. — [NSI Services 2024 PDF](https://www.nsi.bg/en/file/36081/energy_consumption_in_services_disaggregated_data.pdf)
- Courier H53 electricity **7 GWh** is negligible next to warehousing H52 **498 GWh** — “logistics” DEMO should be driven by H52 cold/storage loads, not H53. — [NSI Services](https://www.nsi.bg/en/statistical-data/424/1341)

### Inferences
- **Strict electricity volume rank (BG national, 2024 proxies):**
  1. **manufacturing (C)** — ~7.7 TWh
  2. **retail (G47)** — ~1.4 TWh
  3. **hospitality (I55+Q86.1)** — ~0.90 TWh
  4. **buildings (O)** — ~0.51 TWh
  5. **logistics (H52)** — ~0.50 TWh
  6. **transport (rail/H49 electric + H53)** — ~0.40 TWh
  7. **agri (A)** — ~0.32 TWh
  8. **construction (F)** — ~0.22 TWh
- **Near-ties:** buildings ≈ logistics; either order is defensible for DEMO if buildings is expanded to O+P (~747 GWh), which would clearly outrank logistics.
- **If hospitality includes full Section I + full Q** (hotels+food+health): ~1,452 GWh — would rank **just above retail** on electricity; stick to I55+Q86.1 unless product intent is “tourism + hospitals” broadly.
- **Heat note (not electricity):** hotels also consume large heat/renewables (I55 heat 213 TJ; Section I renewables 5,583 TJ), so **total energy** intensity of hospitality exceeds its electricity rank — useful if DEMO later adds heat.

### Gaps
- No BG kWh/m² or kWh/tonne intensity benchmarks by NACE were collected in this pass (only absolute GWh).
- Ranking is **volume**, not energy intensity per employee/GVA; manufacturing would still dominate on intensity for metals/chemicals, but construction/agri ranks could shift on a per-GVA basis.

---

## Sensible DEMO expenditure ≈ consumption × price values

### Takeaway
Using presentation-scale semi-annual MWh (national÷1000÷2) × Eurostat band IC **X_VAT EUR/MWh** produces DEMO electricity spend that tracks the 2022 crisis (~2× 2020 levels) while keeping manufacturing the clear spend leader and construction/agri the smallest — realistic for EcoNet-Stat sector dashboards.

### Cited Findings
- Price inputs: Eurostat `nrg_pc_205` BG band IC X_VAT semi-annual values (81.6 → 179.4 → 127.1 EUR/MWh path above). — [DBnomics X_VAT](https://api.db.nomics.world/v22/series/Eurostat/nrg_pc_205/S.6000.MWH500-1999.KWH.X_VAT.EUR.BG?observations=1)
- Consumption inputs: 2024 NSI/energy-balance GWh baselines scaled 1/1000 then halved (table in Q1 inferences). — [NSI Industry](https://www.nsi.bg/en/statistical-data/424/1343); [NSI Services](https://www.nsi.bg/en/statistical-data/424/1341); [NSI Energy balance](https://www.nsi.bg/en/statistical-data/77/281)
- Formula identity: expenditure (EUR) = consumption (MWh) × price (EUR/MWh); with price in EUR/kWh multiply by 1000 for EUR/MWh. — [Eurostat Electricity price statistics methodology](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics)

### Inferences
- **Worked DEMO spend examples** (semi-annual MWh × X_VAT EUR/MWh; round to nearest €1k for slides):

| Sector | MWh/H (DEMO) | 2020-H1 @ 82 EUR/MWh | 2022-H2 @ 179 EUR/MWh | 2025-H1 @ 127 EUR/MWh |
|---|---:|---:|---:|---:|
| manufacturing | 3,830 | **~€314k** | **~€686k** | **~€486k** |
| retail | 707 | **~€58k** | **~€127k** | **~€90k** |
| hospitality | 448 | **~€37k** | **~€80k** | **~€57k** |
| buildings | 255 | **~€21k** | **~€46k** | **~€32k** |
| logistics | 249 | **~€20k** | **~€45k** | **~€32k** |
| transport | 198 | **~€16k** | **~€35k** | **~€25k** |
| agri | 158 | **~€13k** | **~€28k** | **~€20k** |
| construction | 108 | **~€9k** | **~€19k** | **~€14k** |

- **Full semi-annual price grid for DEMO generators** (X_VAT EUR/MWh): 2020-H1 **82**; 2020-H2 **84**; 2021-H1 **96**; 2021-H2 **156**; 2022-H1 **174**; 2022-H2 **179**; 2023-H1 **149**; 2023-H2 **136**; 2024-H1 **114**; 2024-H2 **132**; 2025-H1 **127**; 2025-H2 **~135 (estimate)**.
- Hold **consumption volumes roughly flat** across 2020–2025 for DEMO simplicity (or apply ±5–10% noise); the dramatic expenditure variation should come from the **price path**, which matches the historical crisis story.
- Optional: for manufacturing only, blend toward a large-band price (~10–20% below band IC) if DEMO should show industrial tariff discount; not required for relative sector stories.

### Gaps
- Exact national expenditure (MWh × price) by NACE is **not** published; DEMO spend is a constructed product of volume proxies × band IC prices.
- No 2020–2023 annual NACE GWh time series embedded here — volumes are anchored on **2024** structure.
- 2025-H2 price remains an estimate until Eurostat/NSI publish the semester.
- env_ac_pefasu (physical energy flow accounts) was suggested but not pulled; NSI disaggregations + `nrg_pc_205` were sufficient for DEMO baselines.
