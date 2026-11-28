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

export type TopologyNode = {
  id: string;
  kind: string;
  label_bg: string;
  label_en?: string;
  indicator_id?: string;
  indicator_label_bg?: string;
  role: "focal" | "neighbor";
};

export type TopologyEdge = {
  id: string;
  type: string;
  status: string;
  scenario_supported: boolean;
  weight: number | null;
  weight_unit: string | null;
  source_node_id: string;
  target_node_id: string;
  description_bg: string;
  description_en: string;
};

export type TopologyGraph = {
  focal: TopologyNode | null;
  nodes: TopologyNode[];
  edges: TopologyEdge[];
};

export type RelationshipEvidence = {
  id: string;
  relationship_id: string;
  stance: string;
  excerpt_en: string;
  excerpt_bg?: string;
  source_locator?: { url: string; label?: string };
};

export type RelationshipEvidencePayload = {
  relationship: {
    id: string;
    type: string;
    description_bg: string;
    description_en: string;
    scenario_supported: boolean;
    weight: number | null;
  };
  evidence: RelationshipEvidence[];
};