import "server-only";

import { headers } from "next/headers";
import { cache } from "react";
import { appeler, type Relais, type Resultat } from "./appel.ts";
import { cookieDeSession, identifiantDeRequete } from "./relais.ts";
import { Apps, EvenementsWaf, Moi, Wafs } from "./schemas.ts";

const relais = cache(async (): Promise<Relais> => {
  const recus = await headers();
  return {
    cookie: cookieDeSession(recus.get("cookie"), process.env.COOKIE_SESSION ?? "_oauth2_proxy_gh"),
    requete: identifiantDeRequete(recus.get("x-request-id")),
  };
});

const obs = () => process.env.OBS_CONSOLE_URL;
const waf = () => process.env.WAF_OPS_URL;

/** Les deux API calculent le même rôle : l'une prend le relais quand l'autre est en panne. */
export const lireMoi = cache(async (): Promise<Resultat<Moi>> => {
  const r = await relais();
  const moi = await appeler(obs(), "/v1/me", Moi, r);
  return !moi.ok && moi.code === "unreachable" ? appeler(waf(), "/v1/me", Moi, r) : moi;
});

export const lireApps = cache(async () => appeler(obs(), "/v1/apps", Apps, await relais()));

export const lireWafs = cache(async () => appeler(waf(), "/v1/wafs", Wafs, await relais()));

const JOUR_MS = 24 * 60 * 60 * 1000;

/** Requêtes des dernières 24 heures. */
export async function lireLogsWaf(app: string, suite?: string) {
  const q = new URLSearchParams({ app, from: new Date(Date.now() - JOUR_MS).toISOString() });
  if (suite) q.set("cursor", suite);
  return appeler(obs(), `/v1/waf-logs?${q}`, EvenementsWaf, await relais());
}
