import type { ApiEnvelope } from "@/api/types";
import type {
  AnnualMonthlyResult,
  EvaluationResult,
  HourlyPoint,
  NeighborView,
  PresetView,
  SectorParams,
  SectorView,
} from "@/lib/simulationTypes";

type ApiMetric = { energy: number; cost: number; co2: number };

type ApiNeighbor = {
  id: string;
  neighbor_id: string;
  rank?: number;
  code: string;
  title: string;
  scope: string;
  direction?: NeighborView["direction"];
  linkage?: { weight: number; summary_bg: string } | null;
  spill: ApiMetric;
  benefit: ApiMetric;
  good_footer: string;
  bad_footer: string;
  formula: string;
};

type ApiSectorPack = {
  id: string;
  code: string;
  category: string;
  category_label: string;
  short_name: string;
  full_name: string;
  catalog_desc: string;
  connected_labels: string[];
  icon_svg: string;
  subtitle: string;
  base: ApiMetric;
  monthly_weights: number[];
  sync_labels: { low: string; high: string };
  default_params: SectorParams;
  default_focus: string;
  neighbors: ApiNeighbor[];
};

type ApiPreset = {
  id: string;
  sector_id: string;
  badge: string;
  status_type: string;
  title: string;
  summary: string;
  params: SectorParams;
  tags: string[];
};

async function readEnvelope<T>(res: Response): Promise<ApiEnvelope<T>> {
  const body = await res.json();
  if (!res.ok) {
    const err = body as { error?: { message?: string } };
    throw new Error(err.error?.message ?? `HTTP ${res.status}`);
  }
  return body as ApiEnvelope<T>;
}

function mapNeighbor(n: ApiNeighbor, idx: number): NeighborView {
  return {
    id: n.neighbor_id,
    rank: n.rank ?? idx + 1,
    code: n.code,
    title: n.title,
    scope: n.scope,
    direction: n.direction ?? null,
    weight: n.linkage?.weight ?? null,
    basis: n.linkage?.summary_bg ?? null,
    spill: n.spill,
    benefit: n.benefit,
    goodFooter: n.good_footer,
    badFooter: n.bad_footer,
    formula: n.formula,
  };
}

export function mapSectorPack(p: ApiSectorPack): SectorView {
  return {
    id: p.id,
    code: p.code,
    category: p.category,
    categoryLabel: p.category_label,
    shortName: p.short_name,
    fullName: p.full_name,
    catalogDesc: p.catalog_desc,
    connectedLabels: p.connected_labels,
    iconSvg: p.icon_svg,
    subtitle: p.subtitle,
    base: p.base,
    monthlyWeights: p.monthly_weights,
    syncLabels: p.sync_labels,
    defaultParams: p.default_params,
    defaultFocus: p.default_focus,
    neighbors: (p.neighbors ?? []).map(mapNeighbor),
  };
}

function mapPreset(p: ApiPreset): PresetView {
  return {
    id: p.id,
    sectorId: p.sector_id,
    badge: p.badge,
    statusType: p.status_type === "danger" ? "danger" : "good",
    title: p.title,
    summary: p.summary,
    params: p.params,
    tags: p.tags,
  };
}

export async function fetchSimulationSectors(): Promise<ApiEnvelope<SectorView[]>> {
  const res = await fetch("/api/v1/simulation/sectors");
  const env = await readEnvelope<ApiSectorPack[]>(res);
  return { ...env, data: env.data.map(mapSectorPack) };
}

export async function fetchSimulationSector(id: string): Promise<ApiEnvelope<SectorView>> {
  const res = await fetch(`/api/v1/simulation/sectors/${encodeURIComponent(id)}`);
  const env = await readEnvelope<ApiSectorPack>(res);
  return { ...env, data: mapSectorPack(env.data) };
}

export async function fetchSimulationPresets(sectorId?: string): Promise<ApiEnvelope<PresetView[]>> {
  const q = new URLSearchParams();
  if (sectorId) q.set("sector_id", sectorId);
  const res = await fetch(`/api/v1/simulation/presets?${q}`);
  const env = await readEnvelope<ApiPreset[]>(res);
  return { ...env, data: env.data.map(mapPreset) };
}

export async function postSimulationEvaluate(
  sectorId: string,
  params: SectorParams,
  signal?: AbortSignal,
): Promise<ApiEnvelope<EvaluationResult>> {
  const res = await fetch("/api/v1/simulation/evaluate", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sector_id: sectorId, params }),
    signal,
  });
  return readEnvelope<EvaluationResult>(res);
}

export async function postSimulationEvaluateAnnual(
  sectorId: string,
  params: SectorParams,
  signal?: AbortSignal,
): Promise<ApiEnvelope<AnnualMonthlyResult>> {
  const res = await fetch("/api/v1/simulation/evaluate-annual", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ sector_id: sectorId, params }),
    signal,
  });
  return readEnvelope<AnnualMonthlyResult>(res);
}

export async function fetchSimulationHourly(
  sectorId: string,
  params: SectorParams,
  signal?: AbortSignal,
): Promise<ApiEnvelope<HourlyPoint[]>> {
  const q = new URLSearchParams({
    sector_id: sectorId,
    energyCut: String(params.energyCut),
    costCut: String(params.costCut),
    co2Cut: String(params.co2Cut),
    sync: String(params.sync),
  });
  const res = await fetch(`/api/v1/simulation/hourly?${q}`, { signal });
  return readEnvelope<HourlyPoint[]>(res);
}
