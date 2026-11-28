import type { Db } from "mongodb";

export type AnalysisRun = {
  id: string;
  dataset_scope: "LIVE" | "DEMO";
  geo: string;
  method: "descriptive" | "pearson" | "spearman";
  series_a: { entity_kind: string; entity_id: string; indicator_id: string };
  series_b: { entity_kind: string; entity_id: string; indicator_id: string };
  status: "OK" | "INSUFFICIENT_DATA" | "INCOMPATIBLE";
  reasons: string[];
  aligned_n: number;
  frequency?: string | null;
  unit_a?: string | null;
  unit_b?: string | null;
  descriptive?: {
    series_a?: Record<string, number> | null;
    series_b?: Record<string, number> | null;
  };
  association?: { coefficient: number; p_value: null; not_causal: boolean } | null;
  limitations_bg?: string;
  limitations_en?: string;
  manifest?: Record<string, unknown>;
  created_at?: string | Date;
};

export async function listAnalysisRuns(
  db: Db,
  params: { datasetScope: "LIVE" | "DEMO"; method?: string; limit: number },
): Promise<AnalysisRun[]> {
  const filter: Record<string, unknown> = { dataset_scope: params.datasetScope };
  if (params.method) {
    filter.method = params.method;
  }
  return db
    .collection<AnalysisRun>("analysis_runs")
    .find(filter, {
      projection: { _id: 0, seeded_at: 0, registry_version: 0 },
    })
    .sort({ created_at: -1 })
    .limit(params.limit)
    .toArray();
}

export async function getAnalysisRunById(
  db: Db,
  id: string,
  datasetScope: "LIVE" | "DEMO",
): Promise<AnalysisRun | null> {
  return db.collection<AnalysisRun>("analysis_runs").findOne(
    { id, dataset_scope: datasetScope },
    { projection: { _id: 0, seeded_at: 0, registry_version: 0 } },
  );
}