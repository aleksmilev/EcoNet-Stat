import type { Db } from "mongodb";

import { PUBLISHED_OBSERVATION_FILTER } from "@/repositories/published";

export type ObservationDoc = {
  dataset_scope: string;
  identity_hash: string;
  revision: number;
  is_current: boolean;
  activity_id: string;
  indicator_id: string;
  geo: string;
  period?: { start: string; end_exclusive: string; frequency: string };
  dimensions?: Record<string, unknown>;
  value: number | null;
  unit?: string;
  original?: { value_text?: string; unit?: string };
  missing_reason?: string | null;
  value_type?: string;
  quality_flags?: string[];
  source_id?: string;
  dataset_id?: string;
  source_document_id?: string;
  source_locator?: { url?: string; cell?: string };
  retrieved_at?: string;
  publication_status: string;
};

export type ObservationQuery = {
  datasetScope: "LIVE" | "DEMO";
  limit: number;
  geo?: string;
  indicatorId?: string;
  activityIds?: string[];
};

export async function queryPublishedObservations(
  db: Db,
  query: ObservationQuery,
): Promise<ObservationDoc[]> {
  const filter: Record<string, unknown> = {
    dataset_scope: query.datasetScope,
    is_current: true,
    ...PUBLISHED_OBSERVATION_FILTER,
  };
  if (query.geo) {
    filter.geo = query.geo;
  }
  if (query.indicatorId) {
    filter.indicator_id = query.indicatorId;
  }
  if (query.activityIds?.length) {
    filter.activity_id = { $in: query.activityIds };
  }
  return db
    .collection<ObservationDoc>("observations")
    .find(filter, { projection: { _id: 0 } })
    .sort({ "period.start": -1 })
    .limit(query.limit)
    .toArray();
}