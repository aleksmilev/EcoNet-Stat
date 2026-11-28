import { describe, expect, it } from "vitest";

import {
  buildEffectByNodeId,
  defaultPresetChangePct,
  formatScenarioDelta,
  formatScenarioNumeric,
  shouldApplyEvaluateResult,
} from "@/lib/scenario";

describe("formatScenarioNumeric", () => {
  it("returns em dash for null", () => {
    expect(formatScenarioNumeric(null)).toBe("—");
  });
});

describe("formatScenarioDelta", () => {
  it("never shows zero for UNKNOWN", () => {
    expect(formatScenarioDelta(0, "UNKNOWN")).toBe("Неизвестно");
    expect(formatScenarioDelta(null, "UNKNOWN")).toBe("Неизвестно");
  });

  it("formats supported deltas", () => {
    expect(formatScenarioDelta(-15000, "SUPPORTED")).toMatch(/-15/);
  });
});

describe("buildEffectByNodeId", () => {
  it("maps node ids to status", () => {
    const map = buildEffectByNodeId([
      {
        node_id: "a",
        indicator_id: "x",
        unit: "EUR",
        baseline: 1,
        scenario: 2,
        delta: 1,
        status: "SUPPORTED",
      },
      {
        node_id: "b",
        indicator_id: "y",
        unit: "EUR",
        baseline: null,
        scenario: null,
        delta: null,
        status: "UNKNOWN",
      },
    ]);
    expect(map).toEqual({ a: "SUPPORTED", b: "UNKNOWN" });
  });
});

describe("shouldApplyEvaluateResult", () => {
  it("accepts only matching token", () => {
    expect(shouldApplyEvaluateResult(3, 3)).toBe(true);
    expect(shouldApplyEvaluateResult(2, 3)).toBe(false);
  });
});

describe("defaultPresetChangePct", () => {
  it("prefers -10 when in range", () => {
    expect(defaultPresetChangePct(-50, 0)).toBe(-10);
  });
});