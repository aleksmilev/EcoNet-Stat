import { describe, expect, it } from "vitest";

import {
  parseScopeParam,
  sectorParamsSchema,
  simulationEvaluateBodySchema,
} from "@/lib/simulationSchemas";

describe("simulationSchemas", () => {
  it("defaults missing scope to LIVE", () => {
    expect(parseScopeParam(null)).toEqual({ ok: true, scope: "LIVE" });
  });

  it("accepts LIVE", () => {
    expect(parseScopeParam("LIVE")).toEqual({ ok: true, scope: "LIVE" });
  });

  it("rejects the retired DEMO scope", () => {
    expect(parseScopeParam("DEMO")).toEqual({ ok: false });
  });

  it("accepts evaluate body without explicit scope", () => {
    const parsed = simulationEvaluateBodySchema.safeParse({
      sector_id: "manufacturing",
      params: { energyCut: 10, costCut: 0, co2Cut: 0, sync: 50 },
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.dataset_scope).toBe("LIVE");
  });

  it("rejects DEMO evaluate body", () => {
    const parsed = simulationEvaluateBodySchema.safeParse({
      dataset_scope: "DEMO",
      sector_id: "manufacturing",
      params: { energyCut: 10, costCut: 0, co2Cut: 0, sync: 50 },
    });
    expect(parsed.success).toBe(false);
  });

  it("coerces hourly query params", () => {
    const parsed = sectorParamsSchema.safeParse({
      energyCut: "10",
      costCut: "0",
      co2Cut: "5",
      sync: "40",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data).toEqual({ energyCut: 10, costCut: 0, co2Cut: 5, sync: 40 });
    }
  });

  it.each([
    { energyCut: -5, costCut: 0, co2Cut: 0, sync: 50 },
    { energyCut: 51, costCut: 0, co2Cut: 0, sync: 50 },
    { energyCut: 10, costCut: 0, co2Cut: 0, sync: 250 },
    { energyCut: 10, costCut: 0, co2Cut: 0, sync: -20 },
  ])("rejects out-of-range params %o", (params) => {
    expect(sectorParamsSchema.safeParse(params).success).toBe(false);
  });
});
