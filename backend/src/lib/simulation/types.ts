export type MetricTriple = {
  energy: number;
  cost: number;
  co2: number;
};

export type SectorParams = {
  energyCut: number;
  costCut: number;
  co2Cut: number;
  sync: number;
};

export type LinkDirection = "upstream" | "downstream" | "physical";

export type NeighborLinkage = {
  weight: number;
  basis: string[];
  summary_bg: string;
  reference_period?: string | null;
  source_ids?: string[];
};

export type NeighborEffect = {
  id: string;
  neighbor_id: string;
  rank?: number;
  code: string;
  title: string;
  scope: string;
  direction?: LinkDirection | null;
  linkage?: NeighborLinkage | null;
  spill: MetricTriple;
  benefit: MetricTriple;
  good_footer: string;
  bad_footer: string;
  formula: string;
};

export type SectorProfile = {
  id: string;
  dataset_scope: string;
  code: string;
  category: string;
  category_label: string;
  short_name: string;
  full_name: string;
  catalog_desc: string;
  connected_labels: string[];
  icon_svg: string;
  subtitle: string;
  base: MetricTriple;
  monthly_weights: number[];
  sync_labels: { low: string; high: string };
  default_params: SectorParams;
  default_focus: string;
};

export type HourlyHourCoeff = {
  hour: number;
  tariff: number;
  intercept: number;
  energy_delta: number;
  sync_delta: number;
};

export type HourlyTemplate = {
  id?: string;
  sector_id: string;
  dataset_scope: string;
  kind: string;
  min_load: number;
  hours: HourlyHourCoeff[];
};

export type SimulationPreset = {
  id: string;
  dataset_scope: string;
  sector_id: string;
  badge: string;
  status_type: string;
  title: string;
  summary: string;
  params: SectorParams;
  tags: string[];
};

export type RelatedImpact = {
  id: string;
  code: string;
  title: string;
  scope: string;
  footer: string;
  energy: number;
  cost: number;
  co2: number;
  formula: string;
  direction: LinkDirection | null;
  weight: number | null;
  basis: string | null;
};

export type EdgeImpact = {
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
  basis: string | null;
};

export type EvaluationResult = {
  focal: {
    id: string;
    code: string;
    title: string;
    scope: string;
    footer: string;
    energy: number;
    cost: number;
    co2: number;
  };
  related: RelatedImpact[];
  edges: EdgeImpact[];
  hasReduction: boolean;
  energyClean: boolean;
  costClean: boolean;
  co2Clean: boolean;
  allClean: boolean;
  neighborsEnergy: number;
  neighborsCost: number;
  neighborsCo2: number;
  totalEnergy: number;
  totalCost: number;
  totalCo2: number;
};

export type MonthResult = {
  index: number;
  shortName: string;
  fullName: string;
  weight: number;
  focal: MetricTriple;
  neighbors: MetricTriple;
  total: MetricTriple;
  neighborsBreakdown: Array<{
    id: string;
    code: string;
    title: string;
    energy: number;
    cost: number;
    co2: number;
  }>;
  isClean: boolean;
};

export type AnnualMonthlyResult = {
  months: MonthResult[];
  annualFocal: MetricTriple;
  annualNeighbors: MetricTriple;
  annualTotal: MetricTriple;
  annualNeighborsList: Array<{
    code: string;
    title: string;
    energy: number;
    cost: number;
    co2: number;
    isClean: boolean;
  }>;
  allClean: boolean;
};

export type HourlyPoint = {
  hour: number;
  tariff: number;
  load: number;
};
