import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { parseDemoScopeParam } from "@/lib/simulationSchemas";
import { getSectorPack } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const id = requestId();
  const { id: sectorId } = await params;
  const url = new URL(request.url);
  const scopeResult = parseDemoScopeParam(url.searchParams.get("scope"));
  if (!scopeResult.ok) {
    return apiError("INVALID_INPUT", "Simulation is DEMO-only; use scope=DEMO", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const pack = await getSectorPack(db, sectorId, scopeResult.scope);
  if (!pack) {
    return apiError("NOT_FOUND", `Unknown simulation sector ${sectorId}`, 404, id);
  }
  return apiOk(pack, apiMeta(scopeResult.scope, id));
}
