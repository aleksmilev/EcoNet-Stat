/**
 * Regenerates contracts/fixtures/simulation_evaluate_golden.json from config/simulation/.
 * Run after scripts/derive_sector_links.py changes the neighbour registry:
 *
 *   npx esbuild scripts/generate-simulation-golden.ts --bundle --platform=node \
 *     --tsconfig=tsconfig.json --outfile=/tmp/gen-golden.cjs && node /tmp/gen-golden.cjs
 */
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import {
  evaluateAnnualAndMonthly,
  evaluateHourly,
  evaluateSector,
} from "@/lib/simulation/evaluate";
import type {
  HourlyTemplate,
  NeighborEffect,
  SectorParams,
  SectorProfile,
} from "@/lib/simulation/types";

const root = join(process.cwd(), "..");
const cfgDir = process.env.GOLDEN_CONFIG_DIR ?? join(root, "config", "simulation");
const read = <T>(file: string): T => JSON.parse(readFileSync(join(cfgDir, file), "utf-8")) as T;

const profiles = read<{ profiles: SectorProfile[] }>("sector_profiles.json").profiles;
const effects = read<{ effects: Array<NeighborEffect & { sector_id: string }> }>("neighbor_effects.json").effects;
const hourly = read<{ templates: HourlyTemplate[] }>("hourly_templates.json").templates;
const presets = read<{ presets: Array<{ id: string; sector_id: string; params: SectorParams }> }>("presets.json").presets;

const cases = profiles.flatMap((profile) => {
  const neighbors = effects
    .filter((n) => n.sector_id === profile.id)
    .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0) || a.neighbor_id.localeCompare(b.neighbor_id));
  const template = hourly.find((t) => t.sector_id === profile.id)!;
  const variants: Array<[string, SectorParams]> = [["default", profile.default_params]];
  for (const p of presets.filter((x) => x.sector_id === profile.id)) {
    variants.push([p.id.endsWith("-trap") ? "trap" : "opt", p.params]);
  }
  return variants.map(([label, params]) => {
    const ev = evaluateSector(profile, neighbors, params);
    const annual = evaluateAnnualAndMonthly(profile, neighbors, params);
    return {
      sector_id: profile.id,
      label,
      params,
      evaluate: {
        focal: { energy: ev.focal.energy, cost: ev.focal.cost, co2: ev.focal.co2 },
        neighborsEnergy: ev.neighborsEnergy,
        neighborsCost: ev.neighborsCost,
        neighborsCo2: ev.neighborsCo2,
        totalEnergy: ev.totalEnergy,
        totalCost: ev.totalCost,
        totalCo2: ev.totalCo2,
        allClean: ev.allClean,
        related: ev.related.map((r) => ({ id: r.id, energy: r.energy, cost: r.cost, co2: r.co2, footer: r.footer })),
        edges: ev.edges.map((e) => ({
          id: e.id,
          energy: e.energy,
          cost: e.cost,
          co2: e.co2,
          transferredCount: e.transferredCount,
        })),
      },
      annual: {
        annualFocal: annual.annualFocal,
        annualNeighbors: annual.annualNeighbors,
        annualTotal: annual.annualTotal,
        allClean: annual.allClean,
        month0: {
          focal: annual.months[0]!.focal,
          neighbors: annual.months[0]!.neighbors,
          total: annual.months[0]!.total,
          isClean: annual.months[0]!.isClean,
        },
      },
      hourly: evaluateHourly(template, params),
    };
  });
});

const out = process.env.GOLDEN_OUT ?? join(root, "contracts", "fixtures", "simulation_evaluate_golden.json");
writeFileSync(out, `${JSON.stringify({ version: 2, cases }, null, 2)}\n`);
console.log(`wrote ${cases.length} cases to ${out}`);
