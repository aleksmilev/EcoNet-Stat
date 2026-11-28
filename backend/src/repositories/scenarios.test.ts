import { describe, expect, it } from "vitest";

import { evaluateApprovedModel } from "@/repositories/models";

describe("scenario golden math", () => {
  const expression = {
    op: "multiply" as const,
    args: [{ var: "E" }, { var: "P" }],
  };
  const model = {
    id: "demo",
    version: 1,
    dataset_scope: "DEMO" as const,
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