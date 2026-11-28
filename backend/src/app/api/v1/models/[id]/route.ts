import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { getApprovedModel } from "@/repositories/models";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const traceId = requestId();
  const { id: modelId } = await params;
  const scopeResult = scopeSchema.safeParse(new URL(request.url).searchParams.get("scope") ?? undefined);
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, traceId);
  }
  const db = await requireMongo(traceId);
  if (db instanceof Response) {
    return db;
  }
  const model = await getApprovedModel(db, modelId, scopeResult.data);
  if (!model) {
    return apiError("NOT_FOUND", `Unknown or unapproved model ${modelId}`, 404, traceId);
  }
  return apiOk(model, apiMeta(scopeResult.data, traceId));
}