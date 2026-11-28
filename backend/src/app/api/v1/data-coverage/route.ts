import { apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { getDataCoverage } from "@/repositories/coverage";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET() {
  const id = requestId();
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  return apiOk(await getDataCoverage(db), apiMeta("LIVE", id));
}