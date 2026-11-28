import type { Db } from "mongodb";

import { getMongoDb, pingMongo } from "@/db/mongo";
import { apiError } from "@/lib/api";

export async function requireMongo(id: string): Promise<Db | Response> {
  if (!(await pingMongo())) {
    return apiError("DEPENDENCY_UNAVAILABLE", "MongoDB not ready", 503, id);
  }
  return getMongoDb();
}