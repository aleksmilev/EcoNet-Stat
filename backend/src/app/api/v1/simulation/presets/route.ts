import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { listPresets } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const id = requestId();
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? "DEMO");
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, id);
  }
  if (scopeResult.data !== "DEMO") {
    return apiError("INVALID_INPUT", "Simulation registry currently requires scope=DEMO", 400, id);
  }
  const sectorId = url.searchParams.get("sector_id") ?? undefined;
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const rows = await listPresets(db, { datasetScope: scopeResult.data, sectorId });
  return apiOk(rows, apiMeta(scopeResult.data, id));
}
