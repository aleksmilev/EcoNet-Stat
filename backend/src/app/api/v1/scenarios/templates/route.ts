import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { listScenarioTemplates } from "@/repositories/scenarios";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const traceId = requestId();
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? undefined);
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, traceId);
  }
  const sectorId = url.searchParams.get("sector_id");
  if (!sectorId) {
    return apiError("INVALID_INPUT", "sector_id is required", 400, traceId);
  }
  const db = await requireMongo(traceId);
  if (db instanceof Response) {
    return db;
  }
  const { templates, reason } = await listScenarioTemplates(db, {
    datasetScope: scopeResult.data,
    sectorId,
  });
  return apiOk({ templates, reason: reason ?? null }, apiMeta(scopeResult.data, traceId));
}