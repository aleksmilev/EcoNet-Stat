import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { getRelationshipById, listRelationshipEvidence } from "@/repositories/relationships";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

type Params = { params: Promise<{ id: string }> };

export async function GET(request: Request, { params }: Params) {
  const requestTraceId = requestId();
  const { id: relationshipId } = await params;
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? undefined);
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, requestTraceId);
  }
  const db = await requireMongo(requestTraceId);
  if (db instanceof Response) {
    return db;
  }
  const relationship = await getRelationshipById(db, relationshipId, scopeResult.data);
  if (!relationship) {
    return apiError("NOT_FOUND", `Unknown relationship ${relationshipId}`, 404, requestTraceId);
  }
  const evidence = await listRelationshipEvidence(db, relationshipId, scopeResult.data);
  return apiOk(
    {
      relationship: {
        id: relationship.id,
        type: relationship.type,
        description_bg: relationship.description_bg,
        description_en: relationship.description_en,
        scenario_supported: relationship.scenario_supported,
        weight: relationship.weight,
      },
      evidence,
    },
    apiMeta(scopeResult.data, requestTraceId),
  );
}