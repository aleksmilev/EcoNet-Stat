import { describe, expect, it } from "vitest";

import { evaluateApprovedModel } from "@/repositories/models";
import { pickObservationValue } from "@/repositories/scenarios";

describe("scenario golden math", () => {
  const expression = {
    op: "multiply" as const,
    args: [{ var: "E" }, { var: "P" }],
  };
  const model = {
    id: "identity",
    version: 1,
    dataset_scope: "LIVE" as const,
    relationship_id: "x",
    status: "approved",
    expression,
    inputs: [{ id: "E" }, { id: "P" }],
    output_unit: "EUR",
  };

  it("0% change is identity", () => {
    const E = 1000;
    const P = 150;
    const base = evaluateApprovedModel(model, { E, P });
    const scen = evaluateApprovedModel(model, { E, P });
    expect(scen - base).toBe(0);
  });

  it("-10% consumption reduces expenditure by 15000", () => {
    const E = 1000;
    const P = 150;
    const EPrime = E * 0.9;
    const base = evaluateApprovedModel(model, { E, P });
    const scen = evaluateApprovedModel(model, { E: EPrime, P });
    expect(scen - base).toBe(-15000);
  });
});

describe("pickObservationValue", () => {
  it("returns null when period does not match (no latest fallback)", () => {
    const rows = [{ value: 42, period: { start: "2020-01" }, identity_hash: "h1" }];
    expect(pickObservationValue(rows, "2025")).toBeNull();
  });

  it("returns matching period row", () => {
    const rows = [
      { value: 10, period: { start: "2020-01" }, identity_hash: "old" },
      { value: 99, period: { start: "2025-06" }, identity_hash: "new" },
    ];
    expect(pickObservationValue(rows, "2025")).toEqual({ value: 99, identity_hash: "new" });
  });
});