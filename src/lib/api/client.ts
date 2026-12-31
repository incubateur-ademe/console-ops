import type { z } from "zod";
import { type FieldError, Problem } from "./schemas.ts";

export type ApiFailure = {
  ok: false;
  code: string;
  requestId: string;
  detail?: string;
  fields?: FieldError[];
  operationId?: string;
};
export type ApiResult<T> = { ok: true; data: T } | ApiFailure;

export type Relay = { cookie: string | null; requestId: string };

const READ_TIMEOUT_MS = 8_000;
/** The API queries every hosting region before answering a write. */
const WRITE_TIMEOUT_MS = 45_000;

export async function callApi<S extends z.ZodType>(
  baseUrl: string | undefined,
  path: string,
  schema: S,
  relay: Relay,
  payload?: unknown,
): Promise<ApiResult<z.output<S>>> {
  const fail = (code: string, requestId = relay.requestId): ApiFailure => ({ ok: false, code, requestId });

  if (!relay.cookie) return fail("not_connected");
  if (!baseUrl) {
    logFailure(path, relay.requestId, "service URL is not configured");
    return fail("unreachable");
  }

  const isWrite = payload !== undefined;
  let response: Response;
  let body: unknown;
  try {
    response = await fetch(new URL(path, baseUrl), {
      ...(isWrite && { method: "POST", body: JSON.stringify(payload) }),
      headers: {
        accept: "application/json",
        cookie: relay.cookie,
        "x-request-id": relay.requestId,
        ...(isWrite && { "content-type": "application/json" }),
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(isWrite ? WRITE_TIMEOUT_MS : READ_TIMEOUT_MS),
    });
    body = await response.json().catch(() => null);
  } catch (error) {
    logFailure(path, relay.requestId, error instanceof Error ? error.name : "network error");
    return fail("unreachable");
  }

  if (!response.ok) {
    const problem = Problem.safeParse(body);
    // The API answers without a Problem on a route it does not know, for an action not deployed yet.
    const isMissingRoute = isWrite && (response.status === 404 || response.status === 405);
    const code = problem.success ? problem.data.code : isMissingRoute ? "not_in_service" : "unreachable";
    if (response.status >= 500) logFailure(path, relay.requestId, `${response.status} ${code}`);
    const { request_id, detail, fields, operation_id } = problem.data ?? {};
    return {
      ...fail(code, request_id),
      ...(detail && { detail }),
      ...(fields && { fields }),
      ...(operation_id && { operationId: operation_id }),
    };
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
