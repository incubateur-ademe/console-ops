/**
 * API factice pour le développement local. Les startups et les apps sont inventées.
 * La valeur du cookie de session choisit le rôle : secops, team, member ou none.
 * PANNE=obs ou PANNE=waf coupe les routes de l'API correspondante.
 */
import { createServer } from "node:http";

const PORT = Number(process.env.PORT ?? 4010);
const PANNE = process.env.PANNE;
const ilYA = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const MOI: Record<string, { user: string; role: string; startups: string[] }> = {
  secops: { user: "camille", role: "secops", startups: [] },
  team: { user: "sacha", role: "team", startups: ["potager"] },
  vide: { user: "noa", role: "team", startups: ["marelle"] },
  member: { user: "lou", role: "member", startups: [] },
  none: { user: "externe", role: "none", startups: [] },
};

const apps = () => [
  {
    name: "potager-api",
    startup: "potager",
    platform: "scalingo",
    environment: "production",
    source: { status: "connected", last_line_at: ilYA(2) },
    conformity: { status: "conform", problems: [], checked_at: ilYA(30) },
    grafana_url: "https://grafana.example.org/explore",
  },
  {
    name: "potager-site",
    startup: "potager",
    platform: "coolify",
    environment: "préproduction",
    source: { status: "silent", last_line_at: ilYA(3000) },
    conformity: {
      status: "not_conform",
      problems: [
        { field: "level", message: "Donnez une valeur parmi debug, info, warn et error." },
        { field: "timestamp", message: "Ajoutez une date au format RFC 3339." },
      ],
      checked_at: ilYA(30),
    },
  },
  {
    name: "boussole",
    startup: "boussole",
    platform: "scaleway",
    source: { status: "disconnected", last_line_at: null },
    conformity: { status: "no_logs", problems: [] },
  },
  {
    name: "essai-sans-equipe",
    startup: null,
    platform: "scalingo",
    source: { status: "connected", last_line_at: ilYA(12) },
    conformity: { status: "no_logs", problems: [] },
  },
];

const wafs = () => [
  {
    app: "potager-api",
    startup: "potager",
    stage: "prod",
    hosts: ["potager.example.org", "www.potager.example.org"],
    live: true,
    mode: "block",
    paranoia_blocking: 1,
    paranoia_detection: 2,
    threshold: 5,
    exclusions: [
      { directive: "SecRuleRemoveTargetById 942100 ARGS:description", reason: "Le champ accepte du texte libre." },
    ],
    instances: [{ vm: "waf-a", served: "1.4.0" }],
    gaps: [],
  },
  {
    app: "boussole",
    startup: "boussole",
    stage: "preprod",
    hosts: [],
    live: false,
    mode: "",
    instances: [],
    gaps: ["Aucune instance ne sert cette app."],
  },
];

const evenements = (secops: boolean, page: number) =>
  Array.from({ length: 4 }, (_, i) => ({
    timestamp: ilYA(page * 60 + i * 11),
    app: "potager-api",
    client_ip: `192.0.2.${10 + i}`,
    method: i % 2 ? "GET" : "POST",
    path: i % 2 ? "/recherche" : "/api/parcelles/commentaires",
    status: i === 3 ? 200 : 403,
    blocked: i !== 3,
    rules: [
      {
        id: "942100",
        message: "SQL Injection Attack Detected via libinjection",
        field: i % 2 ? "ARGS:q" : "ARGS:commentaire",
        excerpt: secops ? "1' OR '1'='1" : null,
      },
    ],
  }));

createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const requete = String(req.headers["x-request-id"] ?? "");
  const repondre = (status: number, corps: unknown) => {
    res.writeHead(status, { "content-type": status < 400 ? "application/json" : "application/problem+json" });
    res.end(JSON.stringify(corps));
  };
  const refuser = (status: number, code: string) =>
    repondre(status, { title: code, status, code, request_id: requete });

  const duWaf = url.pathname === "/v1/wafs";
  if ((PANNE === "obs" && !duWaf && url.pathname !== "/v1/me") || (PANNE === "waf" && duWaf)) {
    req.socket.destroy();
    return;
  }

  const cle = /_oauth2_proxy_gh=(\w+)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
  const moi = MOI[cle];
  if (!moi) return refuser(401, "not_connected");
  if (url.pathname === "/v1/me") return repondre(200, moi);
  if (moi.role !== "secops" && moi.role !== "team") return refuser(403, "forbidden");

  const visible = (x: { startup: string | null }) =>
    moi.role === "secops" || (x.startup !== null && moi.startups.includes(x.startup));

  switch (url.pathname) {
    case "/v1/apps":
      return repondre(200, { items: apps().filter(visible) });
    case "/v1/wafs":
      return repondre(200, { checked_at: ilYA(4), items: wafs().filter(visible) });
    case "/v1/waf-logs": {
      const waf = wafs().find((w) => w.app === url.searchParams.get("app"));
      if (!waf || !visible(waf)) return refuser(404, "not_found");
      if (waf.app !== "potager-api") return repondre(200, { items: [], next_cursor: null });
      const suite = url.searchParams.has("cursor");
      return repondre(200, { items: evenements(moi.role === "secops", suite ? 1 : 0), next_cursor: suite ? null : "suite" });
    }
    default:
      return refuser(404, "not_found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`API factice sur http://127.0.0.1:${PORT}`));
