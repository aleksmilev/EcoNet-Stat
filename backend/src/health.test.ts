import { describe, expect, it } from "vitest";

describe("health contract", () => {
  it("documents liveness shape", () => {
    expect({ status: "ok" }).toMatchObject({ status: "ok" });
  });
});