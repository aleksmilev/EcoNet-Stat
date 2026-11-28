import { describe, expect, it } from "vitest";

import { getMongoDb } from "@/db/mongo";
import { queryPublishedObservations } from "@/repositories/observations";

const hasMongo = Boolean(process.env.MONGODB_BACKEND_URI);

describe.skipIf(!hasMongo)("published observations scope", () => {
  it("LIVE and DEMO are distinct", async () => {
    const db = await getMongoDb();
    const live = await queryPublishedObservations(db, {
      datasetScope: "LIVE",
      limit: 50,
      geo: "BG",
    });
    const demo = await queryPublishedObservations(db, {
      datasetScope: "DEMO",
      limit: 50,
      geo: "BG",
    });
    const liveHashes = new Set(live.map((o) => o.identity_hash));
    const demoHashes = new Set(demo.map((o) => o.identity_hash));
    for (const h of demoHashes) {
      expect(liveHashes.has(h)).toBe(false);
    }
    if (live.length > 0 && demo.length > 0) {
      expect(live[0].dataset_scope).toBe("LIVE");
      expect(demo[0].dataset_scope).toBe("DEMO");
    }
  });
});