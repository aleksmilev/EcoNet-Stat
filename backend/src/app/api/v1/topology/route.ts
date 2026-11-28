import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { buildTopologyGraph } from "@/repositories/topology";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const id = requestId();
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? undefined);
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, id);
  }
  const sectorId = url.searchParams.get("sector_id");
  if (!sectorId) {
    return apiError("INVALID_INPUT", "sector_id is required", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const graph = await buildTopologyGraph(db, {
    datasetScope: scopeResult.data,
    sectorId,
  });
  return apiOk(graph, apiMeta(scopeResult.data, id));
}