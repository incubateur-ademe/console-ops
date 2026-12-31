import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import { type ApiResult, callApi, type Relay } from "./client.ts";
import { pickSessionCookie, resolveRequestId } from "./relay.ts";
import { Apps, History, Me, Names, WafEvents, Wafs } from "./schemas.ts";

const getRelay = cache(async (): Promise<Relay> => {
  const received = await headers();
  return {
    cookie: pickSessionCookie(received.get("cookie"), process.env.SESSION_COOKIE_NAME ?? "_oauth2_proxy_gh"),
    requestId: resolveRequestId(received.get("x-request-id")),
  };
});

const obsUrl = () => process.env.OBS_CONSOLE_URL;
const wafUrl = () => process.env.WAF_OPS_URL;

/** Both APIs compute the same role, so one takes over when the other is down. */
export const getMe = cache(async (): Promise<ApiResult<Me>> => {
  const relay = await getRelay();
  const me = await callApi(obsUrl(), "/v1/me", Me, relay);
  return !me.ok && me.code === "unreachable" ? callApi(wafUrl(), "/v1/me", Me, relay) : me;
});

export const getApps = cache(async () => callApi(obsUrl(), "/v1/apps", Apps, await getRelay()));

export const getNames = cache(async () => callApi(obsUrl(), "/v1/names", Names, await getRelay()));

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
