import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { parseDemoScopeParam } from "@/lib/simulationSchemas";
import { listSectorPacks } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(request: Request) {
  const id = requestId();
  const url = new URL(request.url);
  const scopeResult = parseDemoScopeParam(url.searchParams.get("scope"));
  if (!scopeResult.ok) {
    return apiError("INVALID_INPUT", "Simulation is DEMO-only; use scope=DEMO", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const packs = await listSectorPacks(db, scopeResult.scope);
  return apiOk(packs, apiMeta(scopeResult.scope, id));
}
