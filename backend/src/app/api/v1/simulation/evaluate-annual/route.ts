import { z } from "zod";

import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { evaluateAnnualFromDb } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const paramsSchema = z.object({
  energyCut: z.coerce.number().min(0).max(50),
  costCut: z.coerce.number().min(0).max(50),
  co2Cut: z.coerce.number().min(0).max(50),
  sync: z.coerce.number().min(0).max(100),
});

const bodySchema = z.object({
  dataset_scope: z.enum(["LIVE", "DEMO"]).default("DEMO"),
  sector_id: z.string().min(1),
  params: paramsSchema,
});

export async function POST(request: Request) {
  const traceId = requestId();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body", 400, traceId);
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", "Invalid evaluate-annual payload", 400, traceId);
  }
  if (parsed.data.dataset_scope !== "DEMO") {
    return apiError(
      "INVALID_INPUT",
      "Simulation evaluate-annual currently requires scope=DEMO",
      400,
      traceId,
    );
  }
  const db = await requireMongo(traceId);
  if (db instanceof Response) {
    return db;
  }
  const result = await evaluateAnnualFromDb(
    db,
    parsed.data.sector_id,
    parsed.data.dataset_scope,
    parsed.data.params,
  );
  if ("error" in result) {
    return apiError("NOT_FOUND", `Unknown sector ${parsed.data.sector_id}`, 404, traceId);
  }
  return apiOk(result.data, apiMeta(parsed.data.dataset_scope, traceId));
}
