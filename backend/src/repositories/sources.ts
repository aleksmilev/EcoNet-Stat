import type { Db } from "mongodb";

export type SourceDoc = {
  id: string;
  enabled?: boolean;
  provider?: string;
  dataset_id?: string;
  coverage_status?: string;
  license_note?: string;
  url?: string;
};

export async function listSources(db: Db): Promise<SourceDoc[]> {
  return db
    .collection<SourceDoc>("sources")
    .find(
      {},
      {
        projection: {
          id: 1,
          enabled: 1,
          provider: 1,
          dataset_id: 1,
          coverage_status: 1,
          license_note: 1,
          url: 1,
        },
      },
    )
    .sort({ id: 1 })
    .toArray();
}