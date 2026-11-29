export type SectorParams = {
  energyCut: number;
  costCut: number;
  co2Cut: number;
  sync: number;
};

export type MetricTriple = { energy: number; cost: number; co2: number };

export type LinkDirection = "upstream" | "downstream" | "physical";

export type NeighborView = {
  id: string;
  rank: number;
  code: string;
  title: string;
  scope: string;
  direction: LinkDirection | null;
  weight: number | null;
  basis: string | null;
  spill: MetricTriple;
  benefit: MetricTriple;
  goodFooter: string;
  badFooter: string;
  formula: string;
};

/** UI-facing sector pack (mapped from API snake_case). */
export type SectorView = {
  id: string;
  code: string;
  category: string;
  categoryLabel: string;
  shortName: string;
  fullName: string;
  catalogDesc: string;
  connectedLabels: string[];
  iconSvg: string;
  subtitle: string;
  base: MetricTriple;
  monthlyWeights: number[];
  syncLabels: { low: string; high: string };
  defaultParams: SectorParams;
  defaultFocus: string;
  neighbors: NeighborView[];
};

export type PresetView = {
  id: string;
  sectorId: string;
  badge: string;
  statusType: "good" | "danger";
  title: string;
  summary: string;
  params: SectorParams;
  tags: string[];
};

export type HourlyPoint = { hour: number; tariff: number; load: number };

export type SimNode = {
  id: string;
  code: string;
  title: string;
  scope: string;
  footer: string;
  energy: number;
  cost: number;
  co2: number;
  formula?: string;
  direction?: LinkDirection | null;
  weight?: number | null;
  basis?: string | null;
};

export type SimEdge = {
  id: string;
  from: string;
  to: string;
  energy: number;
  cost: number;
  co2: number;
  transferredCount: number;
  label: string;
  formula: string;
  title: string;
  desc: string;
  basis?: string | null;
};

export type EvaluationResult = {
  focal: SimNode;
  related: SimNode[];
  edges: SimEdge[];
  hasReduction: boolean;
  energyClean: boolean;
  costClean: boolean;
  co2Clean: boolean;
  allClean: boolean;
  totalEnergy: number;
  totalCost: number;
  totalCo2: number;
  neighborsEnergy: number;
  neighborsCost: number;
  neighborsCo2: number;
};

export type MonthlyNeighborBreakdown = MetricTriple & {
  id: string;
  code: string;
  title: string;
};

export type AnnualMonthRow = {
  index: number;
  shortName: string;
  fullName: string;
  weight: number;
  focal: MetricTriple;
  neighbors: MetricTriple;
  total: MetricTriple;
  neighborsBreakdown: MonthlyNeighborBreakdown[];
  isClean: boolean;
};

export type AnnualNeighborYearRow = {
  code: string;
  title: string;
  energy: number;
  cost: number;
  co2: number;
  isClean: boolean;
};

export type AnnualMonthlyResult = {
  months: AnnualMonthRow[];
  annualFocal: MetricTriple;
  annualNeighbors: MetricTriple;
  annualTotal: MetricTriple;
  annualNeighborsList: AnnualNeighborYearRow[];
  allClean: boolean;
};

export function formatSigned(val: number, unit: string): string {
  const sign = val > 0 ? "+" : "";
  return `${sign}${val} ${unit}`;
}
