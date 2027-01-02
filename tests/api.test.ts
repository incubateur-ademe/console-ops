import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { callApi } from "@/lib/api/client";
import { isSameOrigin, pickSessionCookie } from "@/lib/api/relay";
import { Me, Operation, PlanRequest, Wafs } from "@/lib/api/schemas";
import { failureMessage } from "@/lib/labels";

const COOKIE = "_oauth2_proxy_gh";
const RELAY = { cookie: `${COOKIE}=secret`, requestId: "req-1" };
const fetchMock = vi.fn<typeof fetch>();

beforeEach(() => {
  vi.stubGlobal("fetch", fetchMock);
  vi.spyOn(console, "error").mockImplementation(() => {});
});
afterEach(() => fetchMock.mockReset());

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });
const getMe = (relay: { cookie: string | null; requestId: string } = RELAY) =>
  callApi("http://api.test", "/v1/me", Me, relay);

test("picks only the session cookie, undecoded, chunks included", () => {
  expect(pickSessionCookie(`other=1; ${COOKIE}=a%2Bb|c=; _oauth2_proxy=x; ${COOKIE}_csrf=z`, COOKIE)).toBe(
    `${COOKIE}=a%2Bb|c=`,
  );
  expect(pickSessionCookie(`${COOKIE}_0=a; x=1; ${COOKIE}_1=b`, COOKIE)).toBe(`${COOKIE}_0=a; ${COOKIE}_1=b`);
  expect(pickSessionCookie("other=1", COOKIE)).toBeNull();
});

test("sends the session cookie and the request id, nothing else", async () => {
  const me = { user: "a", role: "team", startups: ["s"] };
  fetchMock.mockResolvedValue(json(200, me));
  expect(await getMe()).toEqual({ ok: true, data: me });
  expect(fetchMock.mock.calls[0]?.[1]?.headers).toEqual({
    accept: "application/json",
    cookie: RELAY.cookie,
    "x-request-id": "req-1",
  });
});

test("does not call the API without a session", async () => {
  expect(await getMe({ cookie: null, requestId: "r" })).toMatchObject({ ok: false, code: "not_connected" });
  expect(fetchMock).not.toHaveBeenCalled();
});

test("follows the error code, never the title", async () => {
  fetchMock.mockResolvedValueOnce(
    json(403, { title: "not_connected", status: 403, code: "forbidden", request_id: "req-9" }),
  );
  expect(await getMe()).toEqual({ ok: false, code: "forbidden", requestId: "req-9" });
  fetchMock.mockRejectedValueOnce(new TypeError("fetch failed"));
  expect(await getMe()).toMatchObject({ ok: false, code: "unreachable" });

  expect(failureMessage("forbidden").title).toBe("Accès refusé");
  expect(failureMessage("unreachable").title).toBe("Service indisponible");
  expect(failureMessage("something_new").title).toBe("Erreur inattendue");
});

test("posts a write and keeps what the API says about a refusal", async () => {
  const operation_id = "5f0c7a52-3c1c-4d0f-9f5e-0a4f5d6c7b8a";
  fetchMock.mockResolvedValue(json(409, { code: "plan_used", request_id: "req-9", operation_id }));
  const payload = { plan_id: "p", confirmation: null };
  expect(await callApi("http://api.test", "/v1/operations", Operation, RELAY, payload)).toEqual({
    ok: false,
    code: "plan_used",
    requestId: "req-9",
    operationId: operation_id,
  });
  expect(fetchMock.mock.calls[0]?.[1]).toMatchObject({
    method: "POST",
    body: JSON.stringify(payload),
    headers: { "content-type": "application/json", cookie: RELAY.cookie },
  });
});

test("accepts a write only from the console itself", () => {
  const check = (origin?: string) =>
    isSameOrigin(new Headers({ host: "internal:3000", "x-forwarded-host": "console.test", ...(origin && { origin }) }));
  expect(check("https://console.test")).toBe(true);
  expect(check("https://other.test")).toBe(false);
  expect(check("null")).toBe(false);
  expect(check()).toBe(false);
});

test("requires a region for Scaleway and refuses it for Coolify", () => {
  const accepts = (params: object) =>
    PlanRequest.safeParse({ action: "platform.connect", startup: "potager", target: "Projet", params }).success;
  expect(accepts({ platform: "scaleway", region: "fr-par" })).toBe(true);
  expect(accepts({ platform: "scaleway" })).toBe(false);
  expect(accepts({ platform: "coolify" })).toBe(true);
  expect(accepts({ platform: "coolify", region: "fr-par" })).toBe(false);
});

test("reads WAFs with or without their details", () => {
  const waf = { app: "potager-api", startup: "potager", stage: "prod", hosts: [], live: true, mode: "block" };
  const items = [{ ...waf, instances: [], gaps: [] }];
  const checked_at = "2026-01-05T08:00:00Z";
  expect(Wafs.parse({ checked_at, items })).toMatchObject({ items: [{ dns: [] }] });

  const details = { platform: "scalingo", lock: "later", repo: { name: "a", branch: "b", folder: "c" } };
  const fleet = { stages: ["prod"], tasks: [{ name: "audit", gaps: 0 }], vms: [], other_gaps: [], errors: [] };
  expect(Wafs.parse({ checked_at, items: [{ ...items[0], details }], fleet })).toMatchObject({
    items: [{ details: { lock: "later", checklist: [], repo: { lint: [] } } }],
    fleet: { tasks: [{ name: "audit" }] },
  });
});
