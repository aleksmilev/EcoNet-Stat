import { describe, expect, it } from "vitest";

import { formatRelationshipType, formatWeight } from "@/lib/topology";

describe("topology formatters", () => {
  it("maps relationship types to Bulgarian labels", () => {
    expect(formatRelationshipType("COST_TRANSMISSION")).toBe("Предаване на разходи");
  });

  it("does not treat null weight as zero", () => {
    expect(formatWeight(null, null)).toBe("—");
    expect(formatWeight(0, "EUR/MWh")).toBe("0 EUR/MWh");
  });
});