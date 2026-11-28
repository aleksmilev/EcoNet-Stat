import { z } from "zod";

import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { evaluateScenario } from "@/repositories/scenarios";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  dataset_scope: z.enum(["LIVE", "DEMO"]),
  geo: z.string().default("BG"),
  sector_id: z.string().min(1),
  indicator_id: z.string().min(1),
  baseline_period: z.string().min(1),
  intervention_type: z.string().min(1),
  change_pct: z.coerce.number().finite(),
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
    return apiError("INVALID_INPUT", "Invalid scenario payload", 400, traceId);
  }
  if (parsed.data.dataset_scope === "LIVE") {
    return apiError(
      "INVALID_INPUT",
      "LIVE scenario evaluate is not available yet; use dataset_scope=DEMO",
      400,
      traceId,
    );
  }
  const db = await requireMongo(traceId);
  if (db instanceof Response) {
    return db;
  }
  const result = await evaluateScenario(db, parsed.data);
  if ("error" in result) {
    return apiError("INVALID_INPUT", result.message ?? "Invalid input", 400, traceId);
  }
  return apiOk(result.data, apiMeta(parsed.data.dataset_scope, traceId));
}