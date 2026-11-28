import { describe, expect, it } from "vitest";

import { paginationSchema, scopeSchema } from "@/lib/schemas";

describe("scopeSchema", () => {
  it("defaults to LIVE", () => {
    expect(scopeSchema.parse(undefined)).toBe("LIVE");
  });
  it("accepts DEMO", () => {
    expect(scopeSchema.parse("DEMO")).toBe("DEMO");
  });
  it("rejects invalid", () => {
    expect(scopeSchema.safeParse("INVALID").success).toBe(false);
  });
});

describe("paginationSchema", () => {
  it("caps limit", () => {
    expect(paginationSchema.safeParse({ limit: 500 }).success).toBe(false);
  });
});