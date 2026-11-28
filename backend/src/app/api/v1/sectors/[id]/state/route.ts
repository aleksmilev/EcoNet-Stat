import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { getSectorState } from "@/repositories/sector-state";
import { getSectorById } from "@/repositories/sectors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const id = requestId();
  const { id: sectorId } = await params;
  const parsed = scopeSchema.safeParse(new URL(request.url).searchParams.get("scope") ?? undefined);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const sector = await getSectorById(db, sectorId);
  if (!sector) {
    return apiError("NOT_FOUND", `Unknown sector ${sectorId}`, 404, id);
  }
  const state = await getSectorState(db, sectorId, parsed.data);
  return apiOk(state, apiMeta(parsed.data, id));
}