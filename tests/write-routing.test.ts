import { afterEach, expect, test, vi } from "vitest";
import { callApi } from "@/lib/api/client";
import { checkWafApp, createPlan, getOperation, startOperation } from "@/lib/api/index";
import { Plan } from "@/lib/api/schemas";

vi.mock("server-only", () => ({}));
vi.mock("next/headers", () => ({
  headers: async () =>
    new Headers({ cookie: "_oauth2_proxy_gh=secret", host: "console.test", origin: "https://console.test" }),
}));

const fetchMock = vi.fn<typeof fetch>(async () => new Response("404 page not found", { status: 404 }));
vi.stubGlobal("fetch", fetchMock);
vi.stubEnv("OBS_CONSOLE_URL", "http://obs.test");
vi.stubEnv("WAF_OPS_URL", "http://waf.test");
afterEach(() => fetchMock.mockClear());

const calledUrls = () => fetchMock.mock.calls.map(([url]) => String(url));

test("sends WAF writes to waf-ops and the others to obs-console", async () => {
  const operation = { plan_id: "p", confirmation: "app-a" };
  await createPlan({ action: "waf.provision", startup: null, target: "app-a", params: { vm: "vm-a" } });
  await startOperation("waf", operation);
  await getOperation("waf", "id-1");
  await checkWafApp({
    app: "app-a",
    stage: "prod",
    platform: "scalingo",
    repo: "r",
    branch: "main",
    hosts: ["a.test"],
  });
  await createPlan({ action: "platform.disconnect", startup: null, target: "app-a", params: {} } as never);
  await startOperation("obs", operation);
  expect(calledUrls()).toEqual([
    "http://waf.test/v1/plans",
    "http://waf.test/v1/operations",
    "http://waf.test/v1/operations/id-1",
    "http://waf.test/v1/checks/waf-app",
    "http://obs.test/v1/plans",
    "http://obs.test/v1/operations",
  ]);
});

test("tells an action not deployed yet from a broken service", async () => {
  const relay = { cookie: "_oauth2_proxy_gh=secret", requestId: "req-1" };
  expect(await callApi("http://waf.test", "/v1/plans", Plan, relay, {})).toMatchObject({ code: "not_in_service" });
});

test("tells a route missing from waf-ops from an unknown app", async () => {
  const notFound = { type: "about:blank", title: "Ressource introuvable", status: 404, code: "not_found" };
  const plan = () => createPlan({ action: "waf.provision", startup: null, target: "app-a", params: { vm: "vm-a" } });
  const answer = (detail?: string) => Response.json({ ...notFound, request_id: "req-1", detail }, { status: 404 });
  fetchMock.mockResolvedValueOnce(answer()).mockResolvedValueOnce(answer("App absente de l'inventaire."));
  expect(await plan()).toMatchObject({ code: "not_in_service" });
  expect(await plan()).toMatchObject({ code: "not_found" });
});

test("tells an action unknown to waf-ops from refused values", async () => {
  const lock = () => createPlan({ action: "waf.lock", startup: null, target: "app-a", params: {} });
  const answer = (name: string) =>
    Response.json(
      { title: "Valeurs refusées", status: 422, code: "invalid_params", fields: [{ name, message: "refusé" }] },
      { status: 422 },
    );
  fetchMock.mockResolvedValueOnce(answer("action")).mockResolvedValueOnce(answer("target"));
  expect(await lock()).toMatchObject({ code: "not_in_service" });
  expect(await lock()).toMatchObject({ code: "invalid_params" });
});
