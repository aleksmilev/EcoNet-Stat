import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { getSectorPack } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const traceId = requestId();
  const { id: sectorId } = await context.params;
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? "DEMO");
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, traceId);
  }
  if (scopeResult.data !== "DEMO") {
    return apiError("INVALID_INPUT", "Simulation registry currently requires scope=DEMO", 400, traceId);
  }
  const db = await requireMongo(traceId);
  if (db instanceof Response) {
    return db;
  }
  const pack = await getSectorPack(db, sectorId, scopeResult.data);
  if (!pack) {
    return apiError("NOT_FOUND", `Unknown sector ${sectorId}`, 404, traceId);
  }
  return apiOk(pack, apiMeta(scopeResult.data, traceId));
}
