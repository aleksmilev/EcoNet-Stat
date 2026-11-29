import { z } from "zod";

import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { FormulaEvaluationError, FormulaValidationError } from "@/lib/formula";
import { requireMongo } from "@/lib/handler";
import { evaluateApprovedModel, getApprovedModel } from "@/repositories/models";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const bodySchema = z.object({
  dataset_scope: z.literal("LIVE").default("LIVE"),
  model_id: z.string().min(1),
  bindings: z.record(z.coerce.number().finite()),
});

export async function POST(request: Request) {
  const traceId = requestId();
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return apiError("INVALID_INPUT", "Invalid JSON body", 400, traceId);
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return apiError("INVALID_INPUT", "Invalid evaluate payload", 400, traceId);
  }
  const db = await requireMongo(traceId);
  if (db instanceof Response) {
    return db;
  }
  const model = await getApprovedModel(db, parsed.data.model_id, parsed.data.dataset_scope);
  if (!model) {
    return apiError("NOT_FOUND", "Model not found or not approved", 404, traceId);
  }
  const expected = new Set(model.inputs.map((row) => row.id));
  for (const key of Object.keys(parsed.data.bindings)) {
    if (!expected.has(key)) {
      return apiError("INVALID_INPUT", `Unknown binding ${key}`, 400, traceId);
    }
  }
  for (const key of expected) {
    if (!(key in parsed.data.bindings)) {
      return apiError("INVALID_INPUT", `Missing binding ${key}`, 400, traceId);
    }
  }
  try {
    const value = evaluateApprovedModel(model, parsed.data.bindings);
    return apiOk(
      {
        model_id: model.id,
        version: model.version,
        output_unit: model.output_unit,
        value,
        engine_version: model.engine_version ?? "phase15-v1",
      },
      apiMeta(parsed.data.dataset_scope, traceId),
    );
  } catch (err) {
    if (err instanceof FormulaValidationError || err instanceof FormulaEvaluationError) {
      return apiError("INVALID_INPUT", err.message, 400, traceId);
    }
    throw err;
  }
}