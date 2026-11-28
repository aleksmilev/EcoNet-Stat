import type {
  ApiEnvelope,
  CoverageSummary,
  DatasetScope,
  FreshnessEntry,
  Observation,
  ScenarioEvaluateRequest,
  ScenarioEvaluatePayload,
  ScenarioTemplatesPayload,
  Sector,
  SectorState,
  SourceInfo,
  RelationshipEvidencePayload,
  TopologyGraph,
} from "@/api/types";

async function readEnvelope<T>(res: Response): Promise<ApiEnvelope<T>> {
  const body = await res.json();
  if (!res.ok) {
    const err = body as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `HTTP ${res.status}`);
  }
  return body as ApiEnvelope<T>;
}

async function getJson<T>(path: string): Promise<ApiEnvelope<T>> {
  const res = await fetch(path);
  return readEnvelope<T>(res);
}

async function postJson<T>(
  path: string,
  payload: unknown,
  init?: { signal?: AbortSignal },
): Promise<ApiEnvelope<T>> {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    signal: init?.signal,
  });
  return readEnvelope<T>(res);
}

export function fetchSectors() {
  return getJson<Sector[]>("/api/v1/sectors");
}

export function fetchSector(id: string) {
  return getJson<{ sector: Sector; mappings: unknown[] }>(`/api/v1/sectors/${id}`);
}

export function fetchSectorState(id: string, scope: DatasetScope) {
  return getJson<SectorState>(`/api/v1/sectors/${id}/state?scope=${scope}`);
}

export function fetchObservations(params: {
  scope: DatasetScope;
  sectorId?: string;
  indicatorId?: string;
  limit?: number;
}) {
  const q = new URLSearchParams({ scope: params.scope, limit: String(params.limit ?? 50) });
  if (params.sectorId) {
    q.set("sector_id", params.sectorId);
  }
  if (params.indicatorId) {
    q.set("indicator_id", params.indicatorId);
  }
  return getJson<Observation[]>(`/api/v1/observations?${q}`);
}

export function fetchCoverage() {
  return getJson<CoverageSummary>("/api/v1/data-coverage");
}

export function fetchFreshness() {
  return getJson<FreshnessEntry[]>("/api/v1/data-freshness");
}

export function fetchSources() {
  return getJson<SourceInfo[]>("/api/v1/sources");
}

export function fetchTopology(sectorId: string, scope: DatasetScope) {
  const q = new URLSearchParams({ sector_id: sectorId, scope });
  return getJson<TopologyGraph>(`/api/v1/topology?${q}`);
}

export function fetchRelationshipEvidence(relationshipId: string, scope: DatasetScope) {
  const q = new URLSearchParams({ scope });
  return getJson<RelationshipEvidencePayload>(
    `/api/v1/relationships/${relationshipId}/evidence?${q}`,
  );
}

export function fetchScenarioTemplates(scope: DatasetScope, sectorId: string) {
  const q = new URLSearchParams({ scope, sector_id: sectorId });
  return getJson<ScenarioTemplatesPayload>(`/api/v1/scenarios/templates?${q}`);
}

export function evaluateScenario(body: ScenarioEvaluateRequest, signal?: AbortSignal) {
  return postJson<ScenarioEvaluatePayload>("/api/v1/scenarios/evaluate", body, { signal });
}