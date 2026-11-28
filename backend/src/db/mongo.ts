import { MongoClient, type Db } from "mongodb";
import { log } from "@/lib/log";

let client: MongoClient | undefined;
let db: Db | undefined;

function requireUri(): string {
  const uri = process.env.MONGODB_BACKEND_URI;
  if (!uri) {
    throw new Error("MONGODB_BACKEND_URI is not configured");
  }
  return uri;
}

export async function getMongoDb(): Promise<Db> {
  if (db) {
    return db;
  }

  const uri = requireUri();
  const database = process.env.MONGODB_DATABASE ?? "econet_stat";

  client = new MongoClient(uri, {
    serverSelectionTimeoutMS: 5_000,
  });
  await client.connect();
  db = client.db(database);
  log("info", "MongoDB connected", { database });
  return db;
}

export async function pingMongo(): Promise<boolean> {
  try {
    const database = await getMongoDb();
    const result = await database.command({ ping: 1 });
    return result.ok === 1;
  } catch (error) {
    log("warn", "MongoDB ping failed", {
      error: error instanceof Error ? error.message : String(error),
    });
    return false;
  }
}