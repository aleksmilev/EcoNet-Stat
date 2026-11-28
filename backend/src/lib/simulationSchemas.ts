import { z } from "zod";

/** Simulation collections are DEMO-only; reject LIVE explicitly. */
export const demoScopeSchema = z.literal("DEMO");

export const sectorParamsSchema = z.object({
  energyCut: z.coerce.number().finite(),
  costCut: z.coerce.number().finite(),
  co2Cut: z.coerce.number().finite(),
  sync: z.coerce.number().finite(),
});

export const simulationEvaluateBodySchema = z.object({
  dataset_scope: demoScopeSchema,
  sector_id: z.string().min(1),
  params: sectorParamsSchema,
});

export function parseDemoScopeParam(raw: string | null): { ok: true; scope: "DEMO" } | { ok: false } {
  const parsed = demoScopeSchema.safeParse(raw ?? "DEMO");
  if (!parsed.success) {
    return { ok: false };
  }
  return { ok: true, scope: parsed.data };
}
