import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { listMappingsForSector } from "@/repositories/mappings";
import { getSectorById } from "@/repositories/sectors";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Params) {
  const id = requestId();
  const { id: sectorId } = await params;
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const sector = await getSectorById(db, sectorId);
  if (!sector) {
    return apiError("NOT_FOUND", `Unknown sector ${sectorId}`, 404, id);
  }
  const mappings = await listMappingsForSector(db, sectorId);
  return apiOk({ sector, mappings }, apiMeta("LIVE", id));
}