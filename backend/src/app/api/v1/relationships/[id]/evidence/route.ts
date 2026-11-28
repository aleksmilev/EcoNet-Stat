import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { getRelationshipById, listRelationshipEvidence } from "@/repositories/relationships";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const id = requestId();
  const { id: relationshipId } = await context.params;
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? undefined);
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const rel = await getRelationshipById(db, relationshipId, scopeResult.data);
  if (!rel) {
    return apiError("NOT_FOUND", `Relationship ${relationshipId} not found`, 404, id);
  }
  const evidence = await listRelationshipEvidence(db, relationshipId, scopeResult.data);
  return apiOk({ relationship: rel, evidence }, apiMeta(scopeResult.data, id));
}