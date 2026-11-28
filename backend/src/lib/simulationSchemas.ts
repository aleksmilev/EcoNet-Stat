import { z } from "zod";

/** Simulation collections are DEMO-only; reject LIVE explicitly. */
export const demoScopeSchema = z.literal("DEMO");

/**
 * Bounds mirror the UI sliders (SectorWorkspace SLIDERS). Out-of-range values make the
 * engine produce NaN/Infinity (e.g. Math.pow of a negative base), which serialise as null.
 */
export const sectorParamsSchema = z.object({
  energyCut: z.coerce.number().finite().min(0).max(50),
  costCut: z.coerce.number().finite().min(0).max(50),
  co2Cut: z.coerce.number().finite().min(0).max(50),
  sync: z.coerce.number().finite().min(0).max(100),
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
