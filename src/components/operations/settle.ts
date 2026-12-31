import type { ApiResult } from "@/lib/api/client";

/** A Server Action rejects when the console itself cannot be reached. */
export async function settle<T>(call: Promise<ApiResult<T>>): Promise<ApiResult<T>> {
  try {
    return await call;
  } catch {
    return { ok: false, code: "unreachable", requestId: "aucun" };
  }
}
