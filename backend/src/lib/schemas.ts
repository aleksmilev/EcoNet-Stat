import { z } from "zod";

export const scopeSchema = z.enum(["LIVE", "DEMO"]).default("LIVE");

export const paginationSchema = z.object({
  limit: z.coerce.number().int().min(1).max(200).default(50),
});

export function parseSearchParams(url: URL) {
  const raw = Object.fromEntries(url.searchParams.entries());
  return raw;
}