import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { getAnalysisRunById } from "@/repositories/analysis";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const traceId = requestId();
  const { id: runId } = await params;
  const scopeResult = scopeSchema.safeParse(new URL(request.url).searchParams.get("scope") ?? undefined);
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, traceId);
  }
  const db = await requireMongo(traceId);
  if (db instanceof Response) {
    return db;
  }
  const row = await getAnalysisRunById(db, runId, scopeResult.data);
  if (!row) {
    return apiError("NOT_FOUND", `Unknown analysis run ${runId}`, 404, traceId);
  }
  return apiOk(row, apiMeta(scopeResult.data, traceId));
}