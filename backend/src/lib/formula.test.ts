import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

import { approxEqual, evaluateAst, type AstNode } from "@/lib/formula";

describe("formula golden parity", () => {
  it("matches companion plan fixture", () => {
    const path = join(process.cwd(), "..", "contracts", "fixtures", "model_eval_golden.json");
    const golden = JSON.parse(readFileSync(path, "utf-8")) as {
      expression: AstNode;
      bindings: Record<string, number>;
      expected: number;
    };
    const out = evaluateAst(golden.expression, golden.bindings);
    expect(approxEqual(out, golden.expected)).toBe(true);
    expect(out).toBe(150000);
  });
});