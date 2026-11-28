import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { paginationSchema, scopeSchema } from "@/lib/schemas";
import { listMappingsForSector } from "@/repositories/mappings";
import { queryPublishedObservations } from "@/repositories/observations";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const id = requestId();
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? undefined);
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, id);
  }
  const limitResult = paginationSchema.safeParse({ limit: url.searchParams.get("limit") ?? undefined });
  if (!limitResult.success) {
    return apiError("INVALID_INPUT", "Invalid limit (1-200)", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  let activityIds: string[] | undefined;
  const sectorId = url.searchParams.get("sector_id");
  if (sectorId) {
    const mappings = await listMappingsForSector(db, sectorId);
    activityIds = mappings.map((m) => m.economic_activity_id);
    if (activityIds.length === 0) {
      return apiOk([], apiMeta(scopeResult.data, id));
    }
  }
  const indicatorId = url.searchParams.get("indicator_id") ?? undefined;
  const rows = await queryPublishedObservations(db, {
    datasetScope: scopeResult.data,
    limit: limitResult.data.limit,
    geo: "BG",
    indicatorId,
    activityIds,
  });
  return apiOk(rows, apiMeta(scopeResult.data, id));
}