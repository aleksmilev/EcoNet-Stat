import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { parseDemoScopeParam, sectorParamsSchema } from "@/lib/simulationSchemas";
import { evaluateHourlyFromDb } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const id = requestId();
  const url = new URL(request.url);
  const scopeResult = parseDemoScopeParam(url.searchParams.get("scope"));
  if (!scopeResult.ok) {
    return apiError("INVALID_INPUT", "Simulation is DEMO-only; use scope=DEMO", 400, id);
  }
  const sectorId = url.searchParams.get("sector_id");
  if (!sectorId) {
    return apiError("INVALID_INPUT", "sector_id is required", 400, id);
  }
  const paramsParsed = sectorParamsSchema.safeParse({
    energyCut: url.searchParams.get("energyCut") ?? undefined,
    costCut: url.searchParams.get("costCut") ?? undefined,
    co2Cut: url.searchParams.get("co2Cut") ?? undefined,
    sync: url.searchParams.get("sync") ?? undefined,
  });
  if (!paramsParsed.success) {
    return apiError("INVALID_INPUT", "Invalid hourly params (energyCut, costCut, co2Cut, sync)", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const result = await evaluateHourlyFromDb(db, sectorId, scopeResult.scope, paramsParsed.data);
  if ("error" in result) {
    return apiError("NOT_FOUND", `Unknown hourly template for sector ${sectorId}`, 404, id);
  }
  return apiOk(result.data, apiMeta(scopeResult.scope, id));
}
