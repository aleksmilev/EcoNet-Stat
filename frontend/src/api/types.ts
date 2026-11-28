export type DatasetScope = "LIVE" | "DEMO";

export type ApiMeta = {
  dataset_scope: DatasetScope;
  geo: string;
  generated_at: string;
  request_id: string;
};

export type ApiEnvelope<T> = {
  data: T;
  meta: ApiMeta;
};

export type ApiErrorBody = {
  error: { code: string; message: string; request_id: string };
};

export type Sector = {
  id: string;
  label_bg: string;
  label_en: string;
  category?: string;
  coverage_status?: string;
  description_bg?: string;
};

export type Observation = {
  dataset_scope: DatasetScope;
  identity_hash: string;
  activity_id: string;
  indicator_id: string;
  geo: string;
  period?: { start: string; end_exclusive: string; frequency: string };
  value: number | null;
  unit?: string;
  missing_reason?: string | null;
  source_id?: string;
  source_locator?: { url?: string; cell?: string };
  retrieved_at?: string;
  quality_flags?: string[];
};

export type SectorState = {
  sector_id: string;
  mapped_activities: string[];
  entries: { indicator_id: string; activity_id: string; observation: Observation }[];
};

export type CoverageSummary = {
  sectors: { id: string; coverage_status?: string }[];
  indicators: { id: string; coverage_status?: string; priority?: string }[];
  sources: { id: string; coverage_status?: string; enabled?: boolean }[];
};

export type FreshnessEntry = {
  source_id: string;
  last_retrieved_at: string | null;
  last_job_status: string | null;
  last_job_at: string | null;
};

export type SourceInfo = {
  id: string;
  enabled?: boolean;
  provider?: string;
  dataset_id?: string;
  coverage_status?: string;
  url?: string;
};