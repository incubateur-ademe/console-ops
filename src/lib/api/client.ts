import type { z } from "zod";
import { Problem } from "./schemas.ts";

export type ApiFailure = { ok: false; code: string; requestId: string };
export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

export type Relay = { cookie: string | null; requestId: string };

const TIMEOUT_MS = 8_000;

export async function callApi<S extends z.ZodType>(
  baseUrl: string | undefined,
  path: string,
  schema: S,
  relay: Relay,
): Promise<ApiResult<z.output<S>>> {
  const fail = (code: string, requestId = relay.requestId): ApiFailure => ({ ok: false, code, requestId });

  if (!relay.cookie) return fail("not_connected");
  if (!baseUrl) {
    logFailure(path, relay.requestId, "service URL is not configured");
    return fail("unreachable");
  }

  let response: Response;
  let body: unknown;
  try {
    response = await fetch(new URL(path, baseUrl), {
      headers: {
        accept: "application/json",
        cookie: relay.cookie,
        "x-request-id": relay.requestId,
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    body = await response.json().catch(() => null);
  } catch (error) {
    logFailure(path, relay.requestId, error instanceof Error ? error.name : "network error");
    return fail("unreachable");
  }

  if (!response.ok) {
    const problem = Problem.safeParse(body);
    const code = problem.success ? problem.data.code : "unreachable";
    if (response.status >= 500) logFailure(path, relay.requestId, `${response.status} ${code}`);
    return fail(code, problem.data?.request_id ?? relay.requestId);
  }

  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join(".")).join(", ");
    logFailure(path, relay.requestId, `response does not match the contract: ${fields}`);
    return fail("internal");
  }
  return { ok: true, data: parsed.data };
}

function logFailure(path: string, requestId: string, reason: string) {
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "error",
      message: `API call failed: ${reason}`,
      request_id: requestId,
      path: path.split("?")[0],
    }),
  );
}
