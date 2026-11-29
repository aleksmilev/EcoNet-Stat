import { describe, expect, it } from "vitest";

import type { RelationshipDoc } from "@/repositories/relationships";

describe("relationship presentation", () => {
  it("preserves null weight (not zero)", () => {
    const row: RelationshipDoc = {
      id: "cost_edge",
      dataset_scope: "LIVE",
      type: "COST_TRANSMISSION",
      status: "DOCUMENTED",
      scenario_supported: false,
      weight: null,
      weight_unit: null,
      reference_period: null,
      source: {
        entity_id: "energy_supply",
        entity_kind: "supporting_sector",
        indicator_id: "electricity_price",
      },
      target: {
        entity_id: "nace_rev2_C",
        entity_kind: "economic_activity",
        indicator_id: "energy_expenditure",
      },
      related_presentation_sector_ids: ["manufacturing"],
      description_bg: "x",
      description_en: "x",
    };
    expect(row.weight).toBeNull();
    const serialized = JSON.parse(JSON.stringify(row)) as RelationshipDoc;
    expect(serialized.weight).toBeNull();
  });
});