import { NextResponse } from "next/server";
import { pingMongo } from "@/db/mongo";

export async function GET() {
  const mongoOk = await pingMongo();
  if (!mongoOk) {
    return NextResponse.json(
      { status: "not_ready", mongo: "unreachable" },
      { status: 503 },
    );
  }
  return NextResponse.json({ status: "ready", mongo: "ok" });
}