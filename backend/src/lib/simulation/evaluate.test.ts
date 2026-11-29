import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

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

type GoldenCase = {
  sector_id: string;
  label: string;
  params: SectorParams;
  evaluate: {
    focal: { energy: number; cost: number; co2: number };
    neighborsEnergy: number;
    neighborsCost: number;
    neighborsCo2: number;
    totalEnergy: number;
    totalCost: number;
    totalCo2: number;
    allClean: boolean;
    related: Array<{ id: string; energy: number; cost: number; co2: number; footer: string }>;
    edges: Array<{
      id: string;
      energy: number;
      cost: number;
      co2: number;
      transferredCount: number;
    }>;
  };
  annual: {
    annualFocal: { energy: number; cost: number; co2: number };
    annualNeighbors: { energy: number; cost: number; co2: number };
    annualTotal: { energy: number; cost: number; co2: number };
    allClean: boolean;
    month0: {
      focal: { energy: number; cost: number; co2: number };
      neighbors: { energy: number; cost: number; co2: number };
      total: { energy: number; cost: number; co2: number };
      isClean: boolean;
    };
  };
  hourly: Array<{ hour: number; tariff: number; load: number }>;
};

function loadConfig() {
  const root = join(process.cwd(), "..", "config", "simulation");
  const profiles = JSON.parse(readFileSync(join(root, "sector_profiles.json"), "utf-8")) as {
    profiles: SectorProfile[];
  };
  const neighbors = JSON.parse(readFileSync(join(root, "neighbor_effects.json"), "utf-8")) as {
    effects: Array<NeighborEffect & { sector_id: string }>;
  };
  const hourly = JSON.parse(readFileSync(join(root, "hourly_templates.json"), "utf-8")) as {
    templates: HourlyTemplate[];
  };
  return { profiles: profiles.profiles, neighbors: neighbors.effects, hourly: hourly.templates };
}

function approx(a: number, b: number, eps = 1e-9) {
  expect(Math.abs(a - b)).toBeLessThanOrEqual(eps);
}

describe("simulation evaluate golden parity", () => {
  const golden = JSON.parse(
    readFileSync(join(process.cwd(), "..", "contracts", "fixtures", "simulation_evaluate_golden.json"), "utf-8"),
  ) as { cases: GoldenCase[] };
  const cfg = loadConfig();

  it("covers all 8 sectors × default + trap + opt", () => {
    expect(golden.cases).toHaveLength(24);
  });

  for (const c of golden.cases) {
    it(`${c.sector_id}/${c.label}`, () => {
      const profile = cfg.profiles.find((p) => p.id === c.sector_id);
      expect(profile).toBeTruthy();
      const neighbors = cfg.neighbors
        .filter((n) => n.sector_id === c.sector_id)
        .sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0) || a.neighbor_id.localeCompare(b.neighbor_id));
      const template = cfg.hourly.find((t) => t.sector_id === c.sector_id);
      expect(template).toBeTruthy();

      const ev = evaluateSector(profile!, neighbors, c.params);
      approx(ev.focal.energy, c.evaluate.focal.energy);
      approx(ev.focal.cost, c.evaluate.focal.cost);
      approx(ev.focal.co2, c.evaluate.focal.co2);
      expect(ev.neighborsEnergy).toBe(c.evaluate.neighborsEnergy);
      expect(ev.neighborsCost).toBe(c.evaluate.neighborsCost);
      expect(ev.neighborsCo2).toBe(c.evaluate.neighborsCo2);
      expect(ev.totalEnergy).toBe(c.evaluate.totalEnergy);
      expect(ev.totalCost).toBe(c.evaluate.totalCost);
      expect(ev.totalCo2).toBe(c.evaluate.totalCo2);
      expect(ev.allClean).toBe(c.evaluate.allClean);

      expect(ev.related).toHaveLength(c.evaluate.related.length);
      for (let i = 0; i < ev.related.length; i++) {
        const got = ev.related[i]!;
        const exp = c.evaluate.related[i]!;
        expect(got.id).toBe(exp.id);
        approx(got.energy, exp.energy);
        approx(got.cost, exp.cost);
        approx(got.co2, exp.co2);
        expect(got.footer).toBe(exp.footer);
      }

      expect(ev.edges).toHaveLength(c.evaluate.edges.length);
      for (let i = 0; i < ev.edges.length; i++) {
        const got = ev.edges[i]!;
        const exp = c.evaluate.edges[i]!;
        expect(got.id).toBe(exp.id);
        expect(got.energy).toBe(exp.energy);
        expect(got.cost).toBe(exp.cost);
        expect(got.co2).toBe(exp.co2);
        expect(got.transferredCount).toBe(exp.transferredCount);
      }

      const annual = evaluateAnnualAndMonthly(profile!, neighbors, c.params);
      expect(annual.annualFocal).toEqual(c.annual.annualFocal);
      expect(annual.annualNeighbors).toEqual(c.annual.annualNeighbors);
      expect(annual.annualTotal).toEqual(c.annual.annualTotal);
      expect(annual.allClean).toBe(c.annual.allClean);
      expect(annual.months[0]!.focal).toEqual(c.annual.month0.focal);
      expect(annual.months[0]!.neighbors).toEqual(c.annual.month0.neighbors);
      expect(annual.months[0]!.total).toEqual(c.annual.month0.total);
      expect(annual.months[0]!.isClean).toBe(c.annual.month0.isClean);

      const hourly = evaluateHourly(template!, c.params);
      expect(hourly).toEqual(c.hourly);
    });
  }
});
