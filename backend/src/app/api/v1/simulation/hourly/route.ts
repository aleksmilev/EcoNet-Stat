import { z } from "zod";

import { apiError, apiMeta, apiOk, requestId } from "@/lib/api";
import { requireMongo } from "@/lib/handler";
import { scopeSchema } from "@/lib/schemas";
import { evaluateHourlyFromDb } from "@/repositories/simulation";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const querySchema = z.object({
  sector_id: z.string().min(1),
  energyCut: z.coerce.number().min(0).max(50).default(25),
  costCut: z.coerce.number().min(0).max(50).default(25),
  co2Cut: z.coerce.number().min(0).max(50).default(25),
  sync: z.coerce.number().min(0).max(100).default(90),
});

export async function GET(request: Request) {
  const id = requestId();
  const url = new URL(request.url);
  const scopeResult = scopeSchema.safeParse(url.searchParams.get("scope") ?? "DEMO");
  if (!scopeResult.success) {
    return apiError("INVALID_INPUT", "Invalid scope; use LIVE or DEMO", 400, id);
  }
  if (scopeResult.data !== "DEMO") {
    return apiError("INVALID_INPUT", "Simulation hourly currently requires scope=DEMO", 400, id);
  }
  const parsed = querySchema.safeParse({
    sector_id: url.searchParams.get("sector_id") ?? undefined,
    energyCut: url.searchParams.get("energyCut") ?? undefined,
    costCut: url.searchParams.get("costCut") ?? undefined,
    co2Cut: url.searchParams.get("co2Cut") ?? undefined,
    sync: url.searchParams.get("sync") ?? undefined,
  });
  if (!parsed.success) {
    return apiError("INVALID_INPUT", "Invalid hourly query", 400, id);
  }
  const db = await requireMongo(id);
  if (db instanceof Response) {
    return db;
  }
  const result = await evaluateHourlyFromDb(db, parsed.data.sector_id, scopeResult.data, {
    energyCut: parsed.data.energyCut,
    costCut: parsed.data.costCut,
    co2Cut: parsed.data.co2Cut,
    sync: parsed.data.sync,
  });
  if ("error" in result) {
    return apiError("NOT_FOUND", `Unknown sector ${parsed.data.sector_id}`, 404, id);
  }
  return apiOk(result.data, apiMeta(scopeResult.data, id));
}
