import { describe, expect, it } from "vitest";

import { topologyLayout } from "@/lib/topologyLayout";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `n${i + 1}`);

describe("topologyLayout", () => {
  it("keeps the original geometry for three neighbours", () => {
    const l = topologyLayout(ids(3));
    expect(l.height).toBe(420);
    expect(l.positions.focal).toEqual({ x: 28, y: 120, w: 268, h: 180 });
    expect(l.positions.n1).toEqual({ x: 522, y: 20, w: 272, h: 112 });
    expect(l.positions.n3).toEqual({ x: 522, y: 288, w: 272, h: 112 });
    expect([0, 1, 2].map(l.edgeStartOffset)).toEqual([56, 90, 124]);
    expect(l.compact).toBe(false);
  });

  it.each([1, 2, 4, 5, 6, 7, 8])("fits %i neighbours without overlap", (n) => {
    const l = topologyLayout(ids(n));
    const cards = ids(n).map((id) => l.positions[id]!);
    cards.forEach((c, i) => {
      expect(c.y).toBeGreaterThanOrEqual(0);
      expect(c.y + c.h).toBeLessThanOrEqual(l.height);
      if (i > 0) expect(c.y).toBeGreaterThanOrEqual(cards[i - 1]!.y + cards[i - 1]!.h);
    });
    for (let i = 0; i < n; i++) {
      const off = l.edgeStartOffset(i);
      expect(off).toBeGreaterThan(0);
      expect(off).toBeLessThan(l.positions.focal!.h);
    }
  });
});
