import { describe, expect, it } from "vitest";

import { paginationSchema, scopeSchema } from "@/lib/schemas";

describe("scopeSchema", () => {
  it("defaults to LIVE", () => {
    expect(scopeSchema.parse(undefined)).toBe("LIVE");
  });
  it("rejects the retired DEMO scope", () => {
    expect(scopeSchema.safeParse("DEMO").success).toBe(false);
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