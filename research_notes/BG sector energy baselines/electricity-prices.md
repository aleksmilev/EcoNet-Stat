# Eurostat / Bulgaria non-household electricity price history 2020-2025

## Exact or approximate EUR/MWh by semester for BG

### Takeaway
Eurostat `nrg_pc_205` already publishes **exact** semi-annual BG prices through **2025-S2** (no estimate needed). For EcoNet’s MVP slice (`MWH20-499`, `I_TAX`, EUR), prices ran from **111.7 EUR/MWh** in 2020-S1 to a **243.1** peak in 2022-S2, then settled near **167–181** in 2025.

### Cited Findings

**Primary series — EcoNet MVP slice (band IB / `MWH20-499`, all taxes `I_TAX`, EUR)**

API unit is EUR/kWh; EcoNet converts ×1000 → EUR/MWh. Values retrieved 2026-11-28 from Eurostat dissemination API (`updated` 2026-10-19).

| Period | EUR/kWh (API) | EUR/MWh | Notes |
|--------|---------------|---------|-------|
| 2020-S1 | 0.1117 | **111.7** | Pre-crisis baseline |
| 2020-S2 | 0.1150 | **115.0** | |
| 2021-S1 | 0.1222 | **122.2** | |
| 2021-S2 | 0.1853 | **185.3** | First sharp jump |
| 2022-S1 | 0.2165 | **216.5** | |
| 2022-S2 | 0.2431 | **243.1** | Series peak |
| 2023-S1 | 0.1989 | **198.9** | |
| 2023-S2 | 0.1759 | **175.9** | |
| 2024-S1 | 0.1500 | **150.0** | Post-spike trough |
| 2024-S2 | 0.1699 | **169.9** | Partial rebound |
| 2025-S1 | 0.1667 | **166.7** | Published |
| 2025-S2 | 0.1809 | **180.9** | Published |

— [Eurostat API nrg_pc_205 BG MWH20-499 I_TAX](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=I_TAX&currency=EUR&unit=KWH&siec=E7000&time=2020-S1&time=2020-S2&time=2021-S1&time=2021-S2&time=2022-S1&time=2022-S2&time=2023-S1&time=2023-S2&time=2024-S1&time=2024-S2&time=2025-S1&time=2025-S2); [Eurostat databrowser nrg_pc_205](https://ec.europa.eu/eurostat/databrowser/view/nrg_pc_205$defaultview/default/table?lang=en)

**Same band, excluding VAT (`X_VAT`) — Eurostat’s usual business headline tax level**

| Period | EUR/MWh | Period | EUR/MWh |
|--------|---------|--------|---------|
| 2020-S1 | 93.1 | 2023-S1 | 165.8 |
| 2020-S2 | 95.8 | 2023-S2 | 146.6 |
| 2021-S1 | 101.8 | 2024-S1 | 125.0 |
| 2021-S2 | 154.4 | 2024-S2 | 141.6 |
| 2022-S1 | 180.4 | 2025-S1 | 138.9 |
| 2022-S2 | **202.6** (peak) | 2025-S2 | 150.8 |

— [Eurostat API nrg_pc_205 BG MWH20-499 X_VAT](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=X_VAT&currency=EUR&unit=KWH&siec=E7000&time=2020-S1&time=2020-S2&time=2021-S1&time=2021-S2&time=2022-S1&time=2022-S2&time=2023-S1&time=2023-S2&time=2024-S1&time=2024-S2&time=2025-S1&time=2025-S2)

**Same band, excluding all taxes (`X_TAX`) — energy + network only**

| Period | EUR/MWh | Period | EUR/MWh |
|--------|---------|--------|---------|
| 2020-S1 | 92.0 | 2023-S1 | 177.0 |
| 2020-S2 | 94.8 | 2023-S2 | 146.2 |
| 2021-S1 | 89.8 | 2024-S1 | 124.0 |
| 2021-S2 | 176.4 | 2024-S2 | 171.0 |
| 2022-S1 | 244.4 | 2025-S1 | 157.6 |
| 2022-S2 | **364.8** (peak) | 2025-S2 | 149.8 |

— [Eurostat API nrg_pc_205 BG MWH20-499 X_TAX](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=X_TAX&currency=EUR&unit=KWH&siec=E7000&time=2020-S1&time=2020-S2&time=2021-S1&time=2021-S2&time=2022-S1&time=2022-S2&time=2023-S1&time=2023-S2&time=2024-S1&time=2024-S2&time=2025-S1&time=2025-S2)

**Medium industrial band IC (`MWH500-1999`, `X_VAT`) — Eurostat Statistics Explained “medium non-household” definition**

| Period | EUR/MWh | Period | EUR/MWh |
|--------|---------|--------|---------|
| 2020-S1 | 81.6 | 2023-S1 | 149.2 |
| 2020-S2 | 84.3 | 2023-S2 | 136.2 |
| 2021-S1 | 96.2 | 2024-S1 | 113.6 |
| 2021-S2 | 156.4 | 2024-S2 | 132.2 |
| 2022-S1 | 173.6 | 2025-S1 | 127.1 |
| 2022-S2 | **179.4** (peak) | 2025-S2 | 141.3 |

— [Eurostat API nrg_pc_205 BG MWH500-1999 X_VAT](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH500-1999&tax=X_VAT&currency=EUR&unit=KWH&siec=E7000&time=2020-S1&time=2020-S2&time=2021-S1&time=2021-S2&time=2022-S1&time=2022-S2&time=2023-S1&time=2023-S2&time=2024-S1&time=2024-S2&time=2025-S1&time=2025-S2); [Eurostat Electricity price statistics](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics)

- Eurostat defines the article’s “non-household consumers” as the **500–2 000 MWh** band and shows prices **without VAT and other recoverable taxes** (`X_VAT`), because businesses typically recover VAT. — [Eurostat Electricity price statistics](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics)
- NSI Bulgaria is the national source feeding Eurostat under Regulation (EU) 2016/1952; band I2 = 20–500 MWh (maps to Eurostat `MWH20-499` / IB), band I3 = 500–2 000 MWh (`MWH500-1999` / IC); three tax levels match `X_TAX` / `X_VAT` / `I_TAX`. — [NSI electricity prices for final non-household customers](https://www.nsi.bg/en/statistical-data/80/292); [NSI Infostat table](https://www.nsi.bg/en/infostat/526)
- Dataset overall latest period is **2026-S1**; API data timestamp **2026-10-19**. — [Eurostat API response annotations](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=I_TAX&currency=EUR&unit=KWH&siec=E7000&time=2020-S1&time=2025-S2); [EcoNet coverage.md](../../docs/source-catalog/coverage.md)
- Secondary aggregator (Trading Economics) reports BG medium non-household peak **0.24 EUR/kWh** in Dec 2022 and **0.11** in Dec 2024 — consistent in order of magnitude with Eurostat band-IC/`X_VAT` and nearby slices, but not a primary source. — [Trading Economics Bulgaria non-household electricity](https://tradingeconomics.com/bulgaria/electricity-prices-non-household-medium-size-consumers-eurostat-data.html)

### Inferences
- For DEMO seed data aligned with EcoNet LIVE collection, use the **I_TAX / MWH20-499** table above (exact Eurostat cells, not estimates).
- If DEMO is meant to mirror Eurostat’s *published narrative* for industrial users, prefer **`X_VAT`** (or band IC) instead; those are systematically ~15–20% below `I_TAX` for band IB in BG.
- **2025 does not need estimation**: both 2025-S1 and 2025-S2 are published in `nrg_pc_205`.

### Gaps
- NSI Infostat interactive table did not return numeric cells via fetch (filter UI); semester EUR/MWh values above are from Eurostat API, which NSI supplies under the same Regulation.
- Did not pull every band IA–IG for all three tax levels; only IB (`MWH20-499`) full tax triad + IC `X_VAT` for the “medium industrial” comparison.

---

## How sharp was the 2022 spike and 2023–2024 correction?

### Takeaway
On EcoNet’s band (`MWH20-499` `I_TAX`), prices roughly **doubled** from early-2021 to the **2022-S2 peak (243.1 EUR/MWh)**, then fell about **38%** by the **2024-S1 trough (150.0)** — still well above 2020 levels. The `X_TAX` (ex-tax) series spiked even harder in 2022-S2 because Bulgarian **state compensations/subsidies** made tax components negative.

### Cited Findings
- **EcoNet slice (`MWH20-499`, `I_TAX`) path:** 122.2 (2021-S1) → 185.3 (2021-S2, **+51.6%** half-on-half) → 216.5 (2022-S1) → **243.1** (2022-S2 peak). Versus 2020-S1 (111.7): peak is **+117.6%** (~2.2×). — [Eurostat API I_TAX series](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=I_TAX&currency=EUR&unit=KWH&siec=E7000&time=2020-S1&time=2020-S2&time=2021-S1&time=2021-S2&time=2022-S1&time=2022-S2&time=2023-S1&time=2023-S2&time=2024-S1&time=2024-S2&time=2025-S1&time=2025-S2)
- **Correction (`I_TAX` IB):** 243.1 → 198.9 (2023-S1, **−18.2%** from peak) → 175.9 (2023-S2, **−27.6%**) → **150.0** (2024-S1 trough, **−38.3%** from peak). Rebound to 169.9 (2024-S2), then 166.7 / 180.9 in 2025. 2025-S2 remains **+62%** above 2020-S1. — same API source
- **Band IB `X_VAT`:** peak 202.6 (2022-S2); trough 125.0 (2024-S1, **−38.3%** from peak) — nearly the same percentage correction as `I_TAX`. — [Eurostat API X_VAT series](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=X_VAT&currency=EUR&unit=KWH&siec=E7000&time=2020-S1&time=2022-S2&time=2024-S1)
- **Band IB `X_TAX` anomaly:** 2022-S2 = **364.8 EUR/MWh**, *above* `I_TAX` 243.1 — taxes/levies can be **negative** when subsidies/rebates are applied, so excluding all taxes can exceed the all-tax price. — [Eurostat API X_TAX series](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=X_TAX&currency=EUR&unit=KWH&siec=E7000&time=2022-S1&time=2022-S2); [Kaggle European Business Electricity Prices (Eurostat-derived note on negative taxes 2022–2023)](https://www.kaggle.com/datasets/rabieelkharoua/european-business-electricity-prices-2007-2026)
- **Medium band IC `X_VAT`:** 96.2 (2021-S1) → 173.6 (2022-S1) = **+80.5%** YoY — matches Bulgarian press citing Energy Management Institute / Eurostat. Peak milder than IB: **179.4** in 2022-S2; 2024-S1 trough **113.6** (−36.7% from peak). — [Eurostat API MWH500-1999 X_VAT](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH500-1999&tax=X_VAT&currency=EUR&unit=KWH&siec=E7000&time=2021-S1&time=2022-S1&time=2022-S2&time=2024-S1); [24 Chasa / EMI analysis (80.5% rise)](https://www.24chasa.bg/biznes/article/13052212)
- NSI press release (2023-S2): non-household electricity prices **including all taxes, levies and VAT (incl. state compensations)** fell vs 2023-S1 and vs full-year 2022 across all consumption groups; largest annual drop in the biggest consumer group (−26.5%). — [NSI press release 2023-S2](https://www.nsi.bg/en/press-release/electricity-and-natural-gas-prices-to-household-and-final-non-household-customers-for-the-second-semester-of-2023-7245)
- EU-wide context (not BG-specific): non-household ex-tax price peaked at **0.1987 EUR/kWh** in 2022-S2; with non-recoverable taxes, EU peak was **0.2151** in 2023-S1. — [Eurostat Electricity price statistics](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics)

### Inferences
- Spike timing for BG IB: jump begins **2021-S2**, peaks **2022-S2**, not a single-semester shock.
- Correction is real but incomplete: by 2024-S1 prices were ~⅓ below the peak yet still ~⅓–⅔ above 2020 baselines depending on tax slice.
- For DEMO seed realism: a series that only shows a gentle 2022 bump would understate the crisis; EcoNet’s `I_TAX` IB path (≈112 → 243 → 150 → ~170–181) is the right shape.
- Prefer **`I_TAX` or `X_VAT`** over raw **`X_TAX`** for DEMO “effective paid” narratives in 2022–2023, because subsidies invert the usual tax ordering.

### Gaps
- No semester-by-semester decomposition of BG compensation amounts in this note (NSI mentions compensations qualitatively; component dataset is `nrg_pc_205_c`, annual).
- Did not quantify how much of the 2024–2025 rebound is energy vs network vs tax components.

---

## What band/tax combination EcoNet uses (nrg_pc_205)

### Takeaway
EcoNet’s MVP LIVE / DEMO electricity-price slice is **`nrg_pc_205` → `geo=BG`, `nrg_cons=MWH20-499` (band IB), `tax=I_TAX`, `currency=EUR`, `unit=KWH` (`siec=E7000`)**, then converted to **EUR/MWh** (×1000). This is **not** Eurostat’s headline “medium” band (`MWH500-1999` / `X_VAT`).

### Cited Findings
- Worker MVP slice hardcodes: `nrg_cons: MWH20-499`, `tax: I_TAX`, `currency: EUR`, `unit: KWH`, `siec: E7000`, `geo: BG`. — [eurostat_jsonstat.py MVP_SLICE](../../worker/src/econet_worker/collectors/eurostat_jsonstat.py)
- Source config: dataset `NRG_PC_205`, frequency semi-annual, notes that API unit is EUR/kWh and Phase 04 normalizes to EUR/MWh. — [config/sources/eurostat-nrg_pc_205.json](../../config/sources/eurostat-nrg_pc_205.json)
- Coverage catalog: dimensions used are consumption band, tax, currency, geo, time; sample cell for `2026-S1` MWH20-499 tax-included = **0.1644 EUR/kWh** (= **164.4 EUR/MWh**). Phase 05 MVP: band `MWH20-499`, tax `I_TAX`, currency `EUR`. — [docs/source-catalog/coverage.md](../../docs/source-catalog/coverage.md)
- DEMO fixture dimensions match LIVE: `"nrg_cons": "MWH20-499", "tax": "I_TAX", "currency": "EUR"`, unit `EUR_per_MWh`. — [contracts/fixtures/candidate_demo_electricity_price.json](../../contracts/fixtures/candidate_demo_electricity_price.json); correlation fixtures likewise use `I_TAX` / `MWH20-499`
- Indicator registry allows tax codes `X_TAX | X_VAT | I_TAX` and documents band examples like `MWH20-499`. — [config/indicators/indicators.json](../../config/indicators/indicators.json)
- Eurostat methodology: three tax levels — `I_TAX` = all taxes and levies included; `X_VAT` = excluding VAT and other recoverable taxes; `X_TAX` = excluding taxes and levies (energy + network). Non-household article headlines use `X_VAT`. — [Eurostat Electricity price statistics](https://ec.europa.eu/eurostat/statistics-explained/index.php?title=Electricity_price_statistics); [Eurostat API tax dimension labels](https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data/nrg_pc_205?geo=BG&nrg_cons=MWH20-499&tax=I_TAX&currency=EUR&unit=KWH&siec=E7000&time=2025-S1)

### Inferences
- DEMO seed tables should default to **`MWH20-499` + `I_TAX` + EUR/MWh** to stay consistent with collectors, fixtures, and observation contracts.
- Prompt suggestion of “X_TAX or excluding VAT” matches **Eurostat news practice (`X_VAT`)**, not EcoNet’s current MVP (`I_TAX`). If seed data must support both storytelling and LIVE parity, store `I_TAX` as canonical and optionally keep `X_VAT` as a comparison series.
- Band IB (20–499 MWh) is “small-medium” non-household, not the Eurostat article’s “medium industrial” IC (500–1 999 MWh); IB is higher in EUR/MWh than IC for the same tax level.

### Gaps
- No documented product decision in-repo explaining *why* MVP chose `I_TAX` over `X_VAT` (only that it is the configured slice).
- LIVE collector currently requests `lastTimePeriod=1` only; historical 2020–2025 seed series would be DEMO/fixture backfill, not the LIVE poll path.
