import { describe, expect, it } from "vitest";

import { filterSectors, formatObservationValue } from "@/lib/format";

describe("filterSectors", () => {
  const sectors = [
    { id: "a", label_bg: "Транспорт", category: "transport" },
    { id: "b", label_bg: "Индустрия", category: "industry" },
    { id: "c", label_bg: "Сгради", category: "buildings" },
  ];

  it("filters by category", () => {
    expect(filterSectors(sectors, "industry", "")).toHaveLength(1);
    expect(filterSectors(sectors, null, "")).toHaveLength(3);
  });

  it("filters by search query", () => {
    expect(filterSectors(sectors, null, "тран")).toHaveLength(1);
    expect(filterSectors(sectors, "transport", "тран")).toHaveLength(1);
    expect(filterSectors(sectors, "industry", "тран")).toHaveLength(0);
  });
});

describe("formatObservationValue", () => {
  it("marks null as missing", () => {
    expect(formatObservationValue(null, "no_data").isMissing).toBe(true);
    expect(formatObservationValue(12.5, null).isMissing).toBe(false);
  });
});