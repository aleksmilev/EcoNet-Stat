import { describe, expect, it } from "vitest";

import { PUBLISHED_OBSERVATION_FILTER } from "@/repositories/published";

describe("published read filter", () => {
  it("requires published status", () => {
    expect(PUBLISHED_OBSERVATION_FILTER).toEqual({ publication_status: "published" });
  });
});