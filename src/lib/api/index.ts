import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import type { z } from "zod";
import { type ApiResult, callApi, type Relay } from "./client.ts";
import { isSameOrigin, pickSessionCookie, resolveRequestId } from "./relay.ts";
import {
  Alerts,
  Apps,
  Ceilings,
  Credential,
  History,
  InfraAlerts,
  LogLineCheck,
  Me,
  Names,
  Operation,
  type OperationRequest,
  Plan,
  type PlanRequest,
  Platforms,
  PushKey,
  PushSubscriptions,
  Recipients,
  ScalingoApps,
  type ScalingoRegion,
  WafAppCheck,
  type WafAppRequest,
  WafEvents,
  Wafs,
  type WriteApi,
  writeApiOf,
} from "./schemas.ts";

const getRelay = cache(async (): Promise<Relay> => {
  const received = await headers();
  return {
    cookie: pickSessionCookie(received.get("cookie"), process.env.SESSION_COOKIE_NAME ?? "_oauth2_proxy_gh"),
    requestId: resolveRequestId(received.get("x-request-id")),
  };
});

const obsUrl = () => process.env.OBS_CONSOLE_URL;
const wafUrl = () => process.env.WAF_OPS_URL;
const writeUrl = (api: WriteApi) => (api === "waf" ? wafUrl() : obsUrl());

/** Both APIs compute the same role, so one takes over when the other is down. */
export const getMe = cache(async (): Promise<ApiResult<Me>> => {
  const relay = await getRelay();
  const me = await callApi(obsUrl(), "/v1/me", Me, relay);
  return !me.ok && me.code === "unreachable" ? callApi(wafUrl(), "/v1/me", Me, relay) : me;
});

export const getApps = cache(async () => callApi(obsUrl(), "/v1/apps", Apps, await getRelay()));

export const getScalingoApps = async (region: ScalingoRegion) =>
  callApi(obsUrl(), `/v1/scalingo/apps?${new URLSearchParams({ region })}`, ScalingoApps, await getRelay());

export const getNames = cache(async () => callApi(obsUrl(), "/v1/names", Names, await getRelay()));

export const getPlatforms = cache(async () => callApi(obsUrl(), "/v1/platforms", Platforms, await getRelay()));

export const getInfraAlerts = cache(async () => callApi(obsUrl(), "/v1/infra-alerts", InfraAlerts, await getRelay()));

export const getCeilings = cache(async () => callApi(obsUrl(), "/v1/ceilings", Ceilings, await getRelay()));

export const getAlerts = cache(async () => callApi(obsUrl(), "/v1/alerts", Alerts, await getRelay()));

export const getRecipients = cache(async () => callApi(obsUrl(), "/v1/recipients", Recipients, await getRelay()));

export const getPushKey = cache(async () =>
  flagMissingRoute(await callApi(obsUrl(), "/v1/push-key", PushKey, await getRelay())),
);

export const getPushSubscriptions = cache(async () =>
  flagMissingRoute(await callApi(obsUrl(), "/v1/push-subscriptions", PushSubscriptions, await getRelay())),
);

export const getWafs = cache(async () => callApi(wafUrl(), "/v1/wafs", Wafs, await getRelay()));

const DAY_MS = 24 * 60 * 60 * 1000;

export async function getLastDayWafLogs(app: string, cursor?: string) {
  const query = new URLSearchParams({ app, from: new Date(Date.now() - DAY_MS).toISOString() });
  if (cursor) query.set("cursor", cursor);
  return callApi(obsUrl(), `/v1/waf-logs?${query}`, WafEvents, await getRelay());
}

export async function getHistory(cursor?: string) {
  const query = cursor ? `?${new URLSearchParams({ cursor })}` : "";
  return callApi(obsUrl(), `/v1/history${query}`, History, await getRelay());
}

export const getOperation = async (api: WriteApi, id: string) =>
  callApi(writeUrl(api), `/v1/operations/${encodeURIComponent(id)}`, Operation, await getRelay());

export async function createPlan(request: PlanRequest) {
  const api = writeApiOf(request.action);
  const plan = await write(api, "/v1/plans", Plan, request);
  return api === "waf" ? flagMissingRoute(plan) : plan;
}

export const startOperation = (api: WriteApi, request: OperationRequest) =>
  write(api, "/v1/operations", Operation, request);

export const checkLogLine = (line: string) => write("obs", "/v1/checks/log-line", LogLineCheck, { line });

export const checkWafApp = async (request: WafAppRequest) =>
  flagMissingRoute(await write("waf", "/v1/checks/waf-app", WafAppCheck, request));

/** An API may answer `not_found` for a route it does not know too, only without a `detail`. */
function flagMissingRoute<T>(result: ApiResult<T>): ApiResult<T> {
  if (result.ok) return result;
  const isMissingRoute = result.code === "not_found" && !result.detail;
  const isUnknownAction = result.code === "invalid_params" && result.fields?.some((field) => field.name === "action");
  return isMissingRoute || isUnknownAction
    ? { ok: false, code: "not_in_service", requestId: result.requestId }
    : result;
}

export const revealCredential = (operationId: string) =>
  write("obs", `/v1/operations/${encodeURIComponent(operationId)}/credential`, Credential, {});

async function write<S extends z.ZodType>(
  api: WriteApi,
  path: string,
  schema: S,
  payload: unknown,
): Promise<ApiResult<z.output<S>>> {
  const relay = await getRelay();
  if (!isSameOrigin(await headers())) return { ok: false, code: "forbidden", requestId: relay.requestId };
  return callApi(writeUrl(api), path, schema, relay, payload);
}
