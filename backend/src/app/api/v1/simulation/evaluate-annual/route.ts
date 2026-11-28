import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { simulationEvaluateBodySchema } from "@/lib/simulationSchemas";
import { evaluateAnnualFromDb } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(request: Request) {
  const traceId = requestId();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body", 400, traceId);
  }
  const parsed = simulationEvaluateBodySchema.safeParse(body);
  if (!parsed.success) {
    return apiError(
      "INVALID_INPUT",
      "Invalid simulation evaluate-annual payload (DEMO scope + sector_id + params required)",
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
    return apiError("NOT_FOUND", `Unknown simulation sector ${parsed.data.sector_id}`, 404, traceId);
  }
  return apiOk(result.data, apiMeta(parsed.data.dataset_scope, traceId));
}
