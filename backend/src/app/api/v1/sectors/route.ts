import { listPresentationSectors } from "@/repositories/sectors";
import { apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const id = requestId();
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const sectors = await listPresentationSectors(db);
  return apiOk(sectors, apiMeta("LIVE", id));
}