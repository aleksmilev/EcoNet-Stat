import type { Db } from "mongodb";

import { PUBLISHED_OBSERVATION_FILTER } from "@/repositories/published";

export type ObservationDoc = {
  dataset_scope: string;
  identity_hash: string;
  revision: number;
  is_current: boolean;
  indicator_id: string;
  geo: string;
  publication_status: string;
};

export async function listPublishedObservations(
  db: Db,
  datasetScope: "LIVE" | "DEMO",
  limit = 50,
): Promise<ObservationDoc[]> {
  return db
    .collection<ObservationDoc>("observations")
    .find({
      dataset_scope: datasetScope,
      is_current: true,
      ...PUBLISHED_OBSERVATION_FILTER,
    })
    .limit(limit)
    .toArray();
}