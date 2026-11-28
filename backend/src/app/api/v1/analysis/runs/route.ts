import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { paginationSchema, scopeSchema } from "@/lib/schemas";
import { listAnalysisRuns } from "@/repositories/analysis";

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
  const method = url.searchParams.get("method") ?? undefined;
  if (method && !["descriptive", "pearson", "spearman"].includes(method)) {
    return apiError("INVALID_INPUT", "Invalid method", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const rows = await listAnalysisRuns(db, {
    datasetScope: scopeResult.data,
    method,
    limit: limitResult.data.limit,
  });
  return apiOk(rows, apiMeta(scopeResult.data, id));
}