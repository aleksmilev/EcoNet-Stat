import { createHash } from "node:crypto";

import type { Db } from "mongodb";

import { evaluateApprovedModel, getApprovedModel } from "@/repositories/models";
import { queryPublishedObservations } from "@/repositories/observations";
import { listRelationships, type RelationshipDoc } from "@/repositories/relationships";

export type DatasetScope = "LIVE" | "DEMO";

export type ScenarioTemplate = {
  id: string;
  label_bg: string;
  label_en: string;
  intervention_type: string;
  indicator_id: string;
  relationship_id: string;
  model_id: string;
  change_pct_min: number;
  change_pct_max: number;
  assumptions_en: string[];
};

export type ScenarioEvaluateInput = {
  dataset_scope: DatasetScope;
  geo: string;
  sector_id: string;
  indicator_id: string;
  baseline_period: string;
  intervention_type: string;
  change_pct: number;
};

type BaselineResolution = {
  E: number;
  P: number;
  baseline_source: "observations" | "synthetic_fixture";
  consumption_revision?: string;
  price_revision?: string;
};

const FIXTURE_E = 1000;
const FIXTURE_P = 150;
const DEMO_RELATIONSHIP_ID = "demo_accounting_identity_note";

function manifestHash(payload: Record<string, unknown>): string {
  return createHash("sha256").update(JSON.stringify(payload)).digest("hex").slice(0, 32);
}

/** Exported for unit tests — requires period match; no silent latest fallback. */
export function pickObservationValue(
  rows: { value: number | null; identity_hash?: string; period?: { start: string } }[],
  periodHint: string,
): { value: number; identity_hash?: string } | null {
  const withValue = rows.filter((r) => r.value !== null && r.value !== undefined);
  if (!withValue.length) return null;
  const matched = withValue.find((r) => r.period?.start?.startsWith(periodHint));
  if (!matched) return null;
  return { value: matched.value as number, identity_hash: matched.identity_hash };
}

export async function resolveBaseline(
  db: Db,
  scope: DatasetScope,
  geo: string,
  baselinePeriod: string,
): Promise<BaselineResolution> {
  const cons = await queryPublishedObservations(db, {
    datasetScope: scope,
    limit: 50,
    geo,
    indicatorId: "electricity_consumption",
    activityIds: ["nace_rev2_C"],
  });
  const price = await queryPublishedObservations(db, {
    datasetScope: scope,
    limit: 50,
    geo,
    indicatorId: "electricity_price",
    activityIds: ["energy_supply"],
  });
  const eRow = pickObservationValue(cons, baselinePeriod.slice(0, 4));
  const pRow = pickObservationValue(price, baselinePeriod.slice(0, 4));
  if (eRow && pRow) {
    return {
      E: eRow.value,
      P: pRow.value,
      baseline_source: "observations",
      consumption_revision: eRow.identity_hash,
      price_revision: pRow.identity_hash,
    };
  }
  return {
    E: FIXTURE_E,
    P: FIXTURE_P,
    baseline_source: "synthetic_fixture",
  };
}

export async function listScenarioTemplates(
  db: Db,
  params: { datasetScope: DatasetScope; sectorId: string },
): Promise<{ templates: ScenarioTemplate[]; reason?: string }> {
  if (params.datasetScope === "LIVE") {
    const rels = await listRelationships(db, { datasetScope: "LIVE", sectorId: params.sectorId });
    const eligible = rels.filter((r) => r.scenario_supported && (r as RelationshipDoc & { active_model_id?: string }).active_model_id);
    if (eligible.length === 0) {
      return { templates: [], reason: "No LIVE scenario-eligible models" };
    }
    return { templates: [], reason: "LIVE scenario templates not yet published" };
  }

  if (params.sectorId !== "manufacturing") {
    return { templates: [], reason: "Няма сценарии за този сектор" };
  }

  const rel = await db.collection("relationships").findOne({
    id: DEMO_RELATIONSHIP_ID,
    dataset_scope: "DEMO",
    scenario_supported: true,
  });
  if (!rel?.active_model_id) {
    return { templates: [], reason: "Няма активен счетоводен модел за сценарии" };
  }

  return {
    templates: [
      {
        id: "demo_efficiency_consumption",
        label_bg: "Ефективност при постоянен изход",
        label_en: "Efficiency at constant output",
        intervention_type: "efficiency_constant_output",
        indicator_id: "electricity_consumption",
        relationship_id: DEMO_RELATIONSHIP_ID,
        model_id: String(rel.active_model_id),
        change_pct_min: -50,
        change_pct_max: 0,
        assumptions_en: ["Constant effective electricity price P.", "Final consumption boundary for E."],
      },
    ],
  };
}

export async function evaluateScenario(db: Db, input: ScenarioEvaluateInput) {
  if (input.intervention_type !== "efficiency_constant_output") {
    return { error: "INVALID_INPUT", message: "Unsupported intervention_type" } as const;
  }
  if (input.change_pct < -50 || input.change_pct > 0) {
    return { error: "INVALID_INPUT", message: "change_pct must be between -50 and 0" } as const;
  }
  if (input.indicator_id !== "electricity_consumption") {
    return { error: "INVALID_INPUT", message: "Only electricity_consumption supported in MVP" } as const;
  }
  if (input.sector_id !== "manufacturing") {
    return { error: "INVALID_INPUT", message: "Only manufacturing sector supported in MVP" } as const;
  }

  const rel = await db
    .collection<RelationshipDoc & { active_model_id?: string }>("relationships")
    .findOne({
    id: DEMO_RELATIONSHIP_ID,
    dataset_scope: input.dataset_scope,
    scenario_supported: true,
  });

  if (!rel?.active_model_id) {
    return {
      data: {
        coverage_status: "INSUFFICIENT_EVIDENCE",
        reason: "No scenario-eligible active model",
        effects: [],
        assumptions: [],
        limitations: [],
        manifest: { dataset_scope: input.dataset_scope, synthetic: false },
      },
    } as const;
  }

  const model = await getApprovedModel(db, rel.active_model_id, input.dataset_scope);
  if (!model) {
    return {
      data: {
        coverage_status: "INSUFFICIENT_EVIDENCE",
        reason: "Active model not approved",
        effects: [],
        assumptions: [],
        limitations: [],
        manifest: { dataset_scope: input.dataset_scope, synthetic: false },
      },
    } as const;
  }

  const baseline = await resolveBaseline(db, input.dataset_scope, input.geo, input.baseline_period);
  const E = baseline.E;
  const P = baseline.P;
  const EPrime = E * (1 + input.change_pct / 100);

  const baselineExpenditure = evaluateApprovedModel(model, { E, P });
  const scenarioExpenditure = evaluateApprovedModel(model, { E: EPrime, P });

  const manifestCore = {
    dataset_scope: input.dataset_scope,
    sector_id: input.sector_id,
    intervention_type: input.intervention_type,
    change_pct: input.change_pct,
    model_id: model.id,
    model_version: model.version,
    engine_version: model.engine_version ?? "phase15-v1",
    baseline_source: baseline.baseline_source,
    synthetic: baseline.baseline_source === "synthetic_fixture",
  };

  return {
    data: {
      coverage_status: "SUPPORTED",
      outcome: input.change_pct === 0 ? "NO_CHANGE_SUPPORTED" : "NET_REDUCTION_SUPPORTED",
      baseline: {
        electricity_consumption_mwh: E,
        electricity_price_eur_per_mwh: P,
        energy_expenditure_eur: baselineExpenditure,
      },
      scenario: {
        electricity_consumption_mwh: EPrime,
        electricity_price_eur_per_mwh: P,
        energy_expenditure_eur: scenarioExpenditure,
      },
      deltas: {
        electricity_consumption_mwh: EPrime - E,
        energy_expenditure_eur: scenarioExpenditure - baselineExpenditure,
      },
      effects: [
        {
          node_id: "nace_rev2_C",
          indicator_id: "electricity_consumption",
          unit: "MWh",
          baseline: E,
          scenario: EPrime,
          delta: EPrime - E,
          status: "SUPPORTED",
        },
        {
          node_id: "nace_rev2_C",
          indicator_id: "energy_expenditure",
          unit: "EUR",
          baseline: baselineExpenditure,
          scenario: scenarioExpenditure,
          delta: scenarioExpenditure - baselineExpenditure,
          status: "SUPPORTED",
        },
        {
          node_id: "energy_supply",
          indicator_id: "electricity_revenue",
          unit: "EUR",
          baseline: null,
          scenario: null,
          delta: null,
          status: "UNKNOWN",
        },
      ],
      assumptions: [
        "efficiency_constant_output: output held constant; price P unchanged.",
        ...(model.assumptions_en ?? []),
      ],
      limitations: [
        "Accounting identity demonstration only; not causal policy impact.",
        ...(model.limitations_en ?? []),
      ],
      manifest: {
        ...manifestCore,
        manifest_id: manifestHash(manifestCore),
        consumption_revision: baseline.consumption_revision ?? null,
        price_revision: baseline.price_revision ?? null,
      },
    },
  } as const;
}