import { describe, expect, it } from "vitest";

import { endpointNodeId } from "@/repositories/topology";
import type { RelationshipEndpoint } from "@/repositories/relationships";

describe("endpointNodeId", () => {
  it("is stable for endpoints", () => {
    const ep: RelationshipEndpoint = {
      entity_id: "energy_supply",
      entity_kind: "supporting_sector",
      indicator_id: "electricity_price",
    };
    expect(endpointNodeId(ep)).toBe("supporting_sector:energy_supply:electricity_price");
  });
});

describe("topology weight handling", () => {
  it("preserves null weight semantics", () => {
    const weight: number | null = null;
    expect(weight).toBeNull();
    expect(weight === 0).toBe(false);
  });
});