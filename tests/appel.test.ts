import { afterEach, beforeEach, expect, test, vi } from "vitest";
import { appeler } from "@/lib/api/appel";
import { Moi } from "@/lib/api/schemas";

const RELAIS = { cookie: "_oauth2_proxy_gh=secret", requete: "req-1" };
const BASE = "http://api.test";
const requetes = vi.fn<typeof fetch>();
const journal = vi.spyOn(console, "error").mockImplementation(() => {});

beforeEach(() => vi.stubGlobal("fetch", requetes));
afterEach(() => {
  requetes.mockReset();
  journal.mockClear();
});

const json = (status: number, corps: unknown) => new Response(JSON.stringify(corps), { status });
const lire = (relais = RELAIS as { cookie: string | null; requete: string }, base: string | undefined = BASE) =>
  appeler(base, "/v1/me", Moi, relais);

test("relaie le cookie et l'identifiant, et eux seuls", async () => {
  requetes.mockResolvedValue(json(200, { user: "a", role: "team", startups: ["s"] }));
  expect(await lire()).toEqual({ ok: true, data: { user: "a", role: "team", startups: ["s"] } });
  expect(requetes.mock.calls[0]?.[1]?.headers).toEqual({
    accept: "application/json",
    cookie: RELAIS.cookie,
    "x-request-id": "req-1",
  });
});

test("n'appelle pas l'API sans session", async () => {
  expect(await lire({ cookie: null, requete: "r" })).toMatchObject({ ok: false, code: "not_connected" });
  expect(requetes).not.toHaveBeenCalled();
});

test("reprend le code et l'identifiant d'une erreur", async () => {
  requetes.mockResolvedValue(json(403, { title: "x", status: 403, code: "forbidden", request_id: "req-9" }));
  expect(await lire()).toEqual({ ok: false, code: "forbidden", requete: "req-9" });
});

test("rend unreachable sur panne réseau, erreur sans code et adresse absente", async () => {
  requetes.mockRejectedValueOnce(new TypeError("fetch failed"));
  expect(await lire()).toMatchObject({ code: "unreachable" });
  requetes.mockResolvedValueOnce(new Response("<html>", { status: 502 }));
  expect(await lire()).toMatchObject({ code: "unreachable" });
  expect(await appeler(undefined, "/v1/me", Moi, RELAIS)).toMatchObject({ code: "unreachable" });
});

test("refuse une réponse hors contrat sans journaliser son contenu ni la session", async () => {
  requetes.mockResolvedValue(json(200, { user: "confidentiel", role: "roi", startups: [] }));
  expect(await lire()).toMatchObject({ ok: false, code: "internal" });
  const trace = JSON.stringify(journal.mock.calls);
  expect(trace).toContain("role");
  expect(trace).not.toMatch(/confidentiel|secret/);
});
