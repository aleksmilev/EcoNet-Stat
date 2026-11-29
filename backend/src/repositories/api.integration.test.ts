import { describe, expect, it } from "vitest";

import { getMongoDb } from "@/db/mongo";
import { queryPublishedObservations } from "@/repositories/observations";

const hasMongo = Boolean(process.env.MONGODB_BACKEND_URI);

describe.skipIf(!hasMongo)("published observations scope", () => {
  it("serves LIVE observations only", async () => {
    const db = await getMongoDb();
    const live = await queryPublishedObservations(db, {
      datasetScope: "LIVE",
      limit: 50,
      geo: "BG",
    });
    for (const row of live) {
      expect(row.dataset_scope).toBe("LIVE");
    }
  });
});
