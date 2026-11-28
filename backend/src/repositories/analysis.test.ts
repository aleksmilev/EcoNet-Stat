import { describe, expect, it } from "vitest";

import type { AnalysisRun } from "@/repositories/analysis";

describe("analysis run presentation", () => {
  it("does not expose association when status is not OK", () => {
    const row: AnalysisRun = {
      id: "x",
      dataset_scope: "LIVE",
      geo: "BG",
      method: "pearson",
      series_a: { entity_kind: "supporting_sector", entity_id: "energy_supply", indicator_id: "electricity_price" },
      series_b: { entity_kind: "economic_activity", entity_id: "nace_rev2_C", indicator_id: "electricity_consumption" },
      status: "INSUFFICIENT_DATA",
      reasons: ["n_too_small"],
      aligned_n: 0,
      association: null,
    };
    expect(row.association).toBeNull();
    expect(row.status).toBe("INSUFFICIENT_DATA");
  });
});