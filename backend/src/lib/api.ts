import { NextResponse } from "next/server";

export type DatasetScope = "LIVE" | "DEMO";

export type ApiMeta = {
  dataset_scope: DatasetScope;
  geo: string;
  generated_at: string;
  request_id: string;
};

export type ApiErrorBody = {
  error: {
    code: string;
    message: string;
    request_id: string;
  };
};

const NO_STORE = { "Cache-Control": "no-store" };

export function requestId(): string {
  return crypto.randomUUID().slice(0, 8);
}

export function apiMeta(scope: DatasetScope, id: string): ApiMeta {
  return {
    dataset_scope: scope,
    geo: "BG",
    generated_at: new Date().toISOString(),
    request_id: id,
  };
}

export function apiOk<T>(data: T, meta: ApiMeta): NextResponse {
  return NextResponse.json({ data, meta }, { headers: NO_STORE });
}

export function apiError(
  code: string,
  message: string,
  status: number,
  id: string,
): NextResponse {
  const body: ApiErrorBody = { error: { code, message, request_id: id } };
  return NextResponse.json(body, { status, headers: NO_STORE });
}