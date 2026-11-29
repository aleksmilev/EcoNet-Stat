import type {
  AnnualMonthlyResult,
  EvaluationResult,
  HourlyPoint,
  HourlyTemplate,
  NeighborEffect,
  SectorParams,
  SectorProfile,
} from "@/lib/simulation/types";

export const MONTHS_BG = [
  "Яну",
  "Фев",
  "Мар",
  "Апр",
  "Май",
  "Юни",
  "Юли",
  "Авг",
  "Сеп",
  "Окт",
  "Ное",
  "Дек",
] as const;

export const MONTHS_FULL_BG = [
  "Януари",
  "Февруари",
  "Март",
  "Април",
  "Май",
  "Юни",
  "Юли",
  "Август",
  "Септември",
  "Октомври",
  "Ноември",
  "Декември",
] as const;

export function formatSigned(val: number, unit: string): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val} ${unit}`;
}

/** Scenario engine: focal reduction plus per-link spill/benefit; formulas are covered by golden tests. */
export function evaluateSector(
  sector: Pick<SectorProfile, "code" | "full_name" | "short_name" | "base">,
  neighbors: NeighborEffect[],
  p: SectorParams,
): EvaluationResult {
  const eNorm = p.energyCut / 50;
  const cNorm = p.costCut / 50;
  const gNorm = p.co2Cut / 50;
  const sNorm = p.sync / 100;

  const hasReduction = p.energyCut > 0 || p.costCut > 0 || p.co2Cut > 0;

  const focal = {
    id: "focal",
    code: sector.code,
    title: sector.full_name,
    scope: "Целеви сектор",
    footer: `Намаление: -${p.energyCut}% E · -${p.costCut}% € · -${p.co2Cut}% CO₂`,
    energy: -sector.base.energy * eNorm,
    cost: -sector.base.cost * cNorm,
    co2: -sector.base.co2 * gNorm,
  };

  const avgCut = (eNorm + cNorm + gNorm) / 3;
  const spillFactor = avgCut > 0 ? Math.pow(1 - sNorm, 1.45) : 0;
  const benefitFactor = avgCut > 0 ? (0.45 + 0.55 * avgCut) * Math.pow(sNorm, 1.15) : 0;

  const related = neighbors.map((nb) => {
    const energyVal = nb.spill.energy * eNorm * spillFactor + nb.benefit.energy * benefitFactor;
    const costVal = nb.spill.cost * cNorm * spillFactor + nb.benefit.cost * benefitFactor;
    const co2Val = nb.spill.co2 * gNorm * spillFactor + nb.benefit.co2 * benefitFactor;

    const isClean =
      Math.round(energyVal) <= 0 && Math.round(costVal) <= 0 && Math.round(co2Val) <= 0;

    return {
      id: nb.neighbor_id,
      code: nb.code,
      title: nb.title,
      scope: nb.scope,
      footer: isClean ? nb.good_footer : nb.bad_footer,
      energy: energyVal,
      cost: costVal,
      co2: co2Val,
      formula: nb.formula,
      direction: nb.direction ?? null,
      weight: nb.linkage?.weight ?? null,
      basis: nb.linkage?.summary_bg ?? null,
    };
  });

  const edges = related.map((rel, idx) => {
    const eR = Math.round(rel.energy);
    const cR = Math.round(rel.cost);
    const gR = Math.round(rel.co2);
    const transferredCount = [eR > 0, cR > 0, gR > 0].filter(Boolean).length;

    return {
      id: `edge-${idx + 1}`,
      from: "focal",
      to: rel.id,
      energy: eR,
      cost: cR,
      co2: gR,
      transferredCount,
      label: `${formatSigned(eR, "kWh")} · ${formatSigned(cR, "€")} · ${formatSigned(gR, "kg")}`,
      formula: rel.formula,
      title: `${sector.short_name} → ${rel.title}`,
      desc:
        transferredCount === 0
          ? `Без прехвърляне: енергията (${formatSigned(eR, "kWh")}), разходите (${formatSigned(cR, "€")}) и емисиите (${formatSigned(gR, "kg CO₂")}) не нарастват в ${rel.title}.`
          : `Открито прехвърляне по ${transferredCount} от 3 показателя към ${rel.title}.`,
      basis: rel.basis,
    };
  });

  const neighborsEnergy = Math.round(related.reduce((a, r) => a + r.energy, 0));
  const neighborsCost = Math.round(related.reduce((a, r) => a + r.cost, 0));
  const neighborsCo2 = Math.round(related.reduce((a, r) => a + r.co2, 0));

  const energyClean = neighborsEnergy <= 0 && related.every((r) => Math.round(r.energy) <= 0);
  const costClean = neighborsCost <= 0 && related.every((r) => Math.round(r.cost) <= 0);
  const co2Clean = neighborsCo2 <= 0 && related.every((r) => Math.round(r.co2) <= 0);

  return {
    focal,
    related,
    edges,
    hasReduction,
    energyClean,
    costClean,
    co2Clean,
    allClean: energyClean && costClean && co2Clean,
    neighborsEnergy,
    neighborsCost,
    neighborsCo2,
    totalEnergy: Math.round(focal.energy + neighborsEnergy),
    totalCost: Math.round(focal.cost + neighborsCost),
    totalCo2: Math.round(focal.co2 + neighborsCo2),
  };
}

export function evaluateAnnualAndMonthly(
  sector: Pick<SectorProfile, "code" | "full_name" | "short_name" | "base" | "monthly_weights">,
  neighbors: NeighborEffect[],
  p: SectorParams,
): AnnualMonthlyResult {
  const baseSim = evaluateSector(sector, neighbors, p);
  const weights = sector.monthly_weights?.length === 12
    ? sector.monthly_weights
    : [1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1];
  const monthlyScale = 12.5;

  const months = MONTHS_BG.map((mShort, idx) => {
    const w = weights[idx] ?? 1;
    const focalEnergy = Math.round(baseSim.focal.energy * monthlyScale * w);
    const focalCost = Math.round(baseSim.focal.cost * monthlyScale * w);
    const focalCo2 = Math.round(baseSim.focal.co2 * monthlyScale * w);

    const neighborsBreakdown = baseSim.related.map((rel) => ({
      id: rel.id,
      code: rel.code,
      title: rel.title,
      energy: Math.round(rel.energy * monthlyScale * w),
      cost: Math.round(rel.cost * monthlyScale * w),
      co2: Math.round(rel.co2 * monthlyScale * w),
    }));

    const neighborsEnergy = neighborsBreakdown.reduce((a, r) => a + r.energy, 0);
    const neighborsCost = neighborsBreakdown.reduce((a, r) => a + r.cost, 0);
    const neighborsCo2 = neighborsBreakdown.reduce((a, r) => a + r.co2, 0);

    const isClean =
      neighborsEnergy <= 0 &&
      neighborsCost <= 0 &&
      neighborsCo2 <= 0 &&
      neighborsBreakdown.every((r) => r.energy <= 0 && r.cost <= 0 && r.co2 <= 0);

    return {
      index: idx,
      shortName: mShort,
      fullName: MONTHS_FULL_BG[idx]!,
      weight: w,
      focal: { energy: focalEnergy, cost: focalCost, co2: focalCo2 },
      neighbors: { energy: neighborsEnergy, cost: neighborsCost, co2: neighborsCo2 },
      total: {
        energy: focalEnergy + neighborsEnergy,
        cost: focalCost + neighborsCost,
        co2: focalCo2 + neighborsCo2,
      },
      neighborsBreakdown,
      isClean,
    };
  });

  const annualFocal = {
    energy: months.reduce((a, m) => a + m.focal.energy, 0),
    cost: months.reduce((a, m) => a + m.focal.cost, 0),
    co2: months.reduce((a, m) => a + m.focal.co2, 0),
  };

  const annualNeighbors = {
    energy: months.reduce((a, m) => a + m.neighbors.energy, 0),
    cost: months.reduce((a, m) => a + m.neighbors.cost, 0),
    co2: months.reduce((a, m) => a + m.neighbors.co2, 0),
  };

  const annualNeighborsList = baseSim.related.map((rel, rIdx) => {
    const eSum = months.reduce((a, m) => a + m.neighborsBreakdown[rIdx]!.energy, 0);
    const cSum = months.reduce((a, m) => a + m.neighborsBreakdown[rIdx]!.cost, 0);
    const gSum = months.reduce((a, m) => a + m.neighborsBreakdown[rIdx]!.co2, 0);
    return {
      code: rel.code,
      title: rel.title,
      energy: eSum,
      cost: cSum,
      co2: gSum,
      isClean: eSum <= 0 && cSum <= 0 && gSum <= 0,
    };
  });

  return {
    months,
    annualFocal,
    annualNeighbors,
    annualTotal: {
      energy: annualFocal.energy + annualNeighbors.energy,
      cost: annualFocal.cost + annualNeighbors.cost,
      co2: annualFocal.co2 + annualNeighbors.co2,
    },
    annualNeighborsList,
    allClean:
      annualNeighbors.energy <= 0 && annualNeighbors.cost <= 0 && annualNeighbors.co2 <= 0,
  };
}

export function evaluateHourly(template: HourlyTemplate, p: SectorParams): HourlyPoint[] {
  const e = p.energyCut / 50;
  const s = p.sync / 100;
  const minLoad = template.min_load ?? 12;
  return template.hours.map((h) => ({
    hour: h.hour,
    tariff: h.tariff,
    load: Math.max(minLoad, Math.round(h.intercept + h.energy_delta * e + h.sync_delta * s)),
  }));
}
