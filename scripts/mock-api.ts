/**
 * Mock API for local development. Startups and apps are made up.
 * The session cookie value picks the role: secops, team, empty, member or none.
 * OUTAGE=obs or OUTAGE=waf cuts the routes of that API. OUTAGE=platforms, OUTAGE=ceilings,
 * OUTAGE=infra-alerts and OUTAGE=alerts mimic a feature not in service yet.
 * LATENCY_MS=1500 delays every response by 1.5 seconds.
 * Connecting an app named "unknown…" is refused, and an app name containing "fail" stops the operation.
 */
import { createServer } from "node:http";
import { json } from "node:stream/consumers";
import { mockAlerts, mockRecipients, recipientView } from "./mock-alerts.ts";
import { mockPushSubscriptions, PUSH_OUT_OF_SERVICE, PUSH_PUBLIC_KEY, pushView } from "./mock-push.ts";
import { invalid, problem, type Reply } from "./mock-replies.ts";
import type { MockHistoryEntry } from "./mock-rollback.ts";
import {
  checkLogLine,
  checkWafApp,
  createPlan,
  getOperation,
  type MockCeiling,
  type MockInfraAlert,
  type MockPlatform,
  ownersOf,
  revealCredential,
  SCALINGO_APPS,
  startOperation,
  TIERS,
} from "./mock-writes.ts";

const PORT = Number(process.env.PORT ?? 4010);
const OUTAGE = process.env.OUTAGE;
const LATENCY_MS = Number(process.env.LATENCY_MS ?? 0);
const minutesAgo = (minutes: number) => new Date(Date.now() - minutes * 60_000).toISOString();

const ACCOUNTS: Record<string, { user: string; role: string; startups: string[] }> = {
  secops: { user: "camille", role: "secops", startups: [] },
  team: { user: "sacha", role: "team", startups: ["potager"] },
  empty: { user: "noa", role: "team", startups: ["marelle"] },
  member: { user: "lou", role: "member", startups: [] },
  none: { user: "externe", role: "none", startups: [] },
};

const apps = () => [
  {
    name: "potager-api",
    startup: "potager",
    platform: "scalingo",
    region: "osc-fr1",
    environment: "production",
    source: { status: "connected", last_line_at: minutesAgo(2) },
    conformity: { status: "conform", problems: [], checked_at: minutesAgo(30) },
    grafana_url: "https://grafana.example.org/explore",
  },
  {
    name: "potager-site",
    startup: "potager",
    platform: "coolify",
    environment: "préproduction",
    source: { status: "silent", last_line_at: minutesAgo(3000) },
    conformity: {
      status: "not_conform",
      problems: [
        { field: "level", message: "Donnez une valeur parmi debug, info, warn et error." },
        { field: "timestamp", message: "Ajoutez une date au format RFC 3339." },
      ],
      checked_at: minutesAgo(30),
    },
  },
  {
    name: "potager-worker",
    startup: "potager",
    platform: "scalingo",
    region: "osc-fr1",
    environment: "production",
    source: { status: "disconnected", last_line_at: null },
    conformity: { status: "no_logs", problems: [] },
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
    region: "osc-fr1",
    source: { status: "connected", last_line_at: minutesAgo(12) },
    conformity: { status: "no_logs", problems: [] },
  },
];

const SERVED = "attend la pile obs";
const PROD_VMS = ["waf-a", "waf-b"].map((vm) => ({ vm, served: SERVED }));
const LOGS_URL = "https://logs.example.org/";
const GRAPHS_URL = "https://grafana.example.org/d/waf";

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
    instances: PROD_VMS,
    gaps: [],
    rate_limits: {
      default: { events: 300, window: "1m" },
      zones: [
        {
          name: "connexion",
          paths: ["/connexion", "/api/session/*"],
          methods: ["POST"],
          events: 10,
          window: "1m",
          reason: "Limiter les essais de mot de passe.",
        },
        { name: "export", paths: ["/export"], events: 5, window: "10m", reason: "L'export est lent." },
      ],
    },
    dns: [
      {
        host: "potager.example.org",
        type: "A",
        value: "192.0.2.10, 192.0.2.11",
        cloudflare: "non",
        state: "ok au dernier audit",
        valid: true,
      },
      {
        host: "www.potager.example.org",
        type: "CNAME",
        value: "potager.example.org",
        cloudflare: "non",
        state: "www.potager.example.org résout vers 198.51.100.7 au lieu de 192.0.2.10 et 192.0.2.11",
        valid: false,
      },
    ],
    details: {
      platform: "scaleway-serverless",
      mode_until: minutesAgo(-3 * 24 * 60),
      lock: "set",
      checklist: [
        { name: "Dossier waf/ dans le dépôt", status: "ok", detail: "lint sans erreur au commit 1a2b3c4" },
        { name: "DNS vers le WAF", status: "failed", detail: "1 domaine sur 2 à corriger" },
        { name: "Certificat", status: "unknown", detail: "pas encore audité" },
        { name: "Origine fermée", status: "waiting" },
      ],
      instances: [
        {
          vm: "waf-a",
          ip: "192.0.2.10",
          resource: "waf-a-potager-api",
          logs_url: LOGS_URL,
          refusals_url: `${LOGS_URL}?status=403`,
          graphs_url: GRAPHS_URL,
          traffic_24h: { requests: 12480, status_403: 38, status_429: 4, status_5xx: 0 },
        },
        { vm: "waf-b", ip: "192.0.2.11", resource: "waf-b-potager-api", logs_url: LOGS_URL },
      ],
      repo: {
        name: "example/potager-api",
        branch: "main",
        folder: "waf",
        commit: "1a2b3c4d5e6f708192a3b4c5d6e7f8091a2b3c4d",
        pull_request: {
          number: 42,
          url: "https://github.com/example/potager-api/pull/42",
          title: "Autoriser le texte libre dans la description",
          author: "camille",
          committed_at: minutesAgo(6000),
        },
      },
      notes: ["Le certificat expire dans 62 jours.", "Le domaine nu passe par un enregistrement A."],
    },
  },
  {
    app: "boussole",
    startup: "boussole",
    stage: "preprod",
    hosts: [],
    live: false,
    mode: "",
    instances: [{ vm: "waf-preprod-a", served: SERVED }],
    gaps: ["La branche principale n'est pas protégée."],
    dns: [
      {
        host: "boussole.example.org",
        type: "A",
        value: "192.0.2.20",
        cloudflare: "proxy au choix",
        state: "contrôlé une fois l'app live",
        valid: true,
      },
    ],
    details: {
      platform: "autre-plateforme",
      lock: "unset",
      checklist: [{ name: "En service (live)", status: "waiting", detail: "live: false dans l'inventaire" }],
      instances: [{ vm: "waf-preprod-a", ip: "192.0.2.20", resource: "waf-preprod-a-boussole" }],
      repo: {
        name: "example/boussole",
        branch: "main",
        folder: "waf",
        commit: "9f8e7d6c5b4a39281706f5e4d3c2b1a098765432",
        pull_request: { title: "Ajouter le dossier waf", author: "sacha" },
        lint: ["rate-limits.yaml, ligne 4 : fenêtre invalide"],
        errors: ["CODEOWNERS illisible"],
      },
    },
  },
  {
    app: "grande-bibliotheque",
    startup: "bibliotheque",
    stage: "prod",
    hosts: [
      "bibliotheque.example.org",
      "www.bibliotheque.example.org",
      "catalogue.bibliotheque.example.org",
      "reservations.bibliotheque.example.org",
      "bibliotheque.example.net",
      "www.bibliotheque.example.net",
      "catalogue.bibliotheque.example.net",
      "bibliotheque.example.com",
    ],
    live: true,
    mode: "block",
    instances: PROD_VMS,
    gaps: ["La branche principale n'est pas protégée.", "Le fichier CODEOWNERS contient une erreur."],
  },
];

const fleet = () => ({
  stages: ["preprod", "prod"],
  repos_read_at: minutesAgo(35),
  tasks: [
    { name: "audit", checked_at: minutesAgo(20), gaps: 1 },
    { name: "github", checked_at: minutesAgo(35), gaps: 0, error: "réponse 502 de GitHub" },
    { name: "cloudflare", gaps: 0 },
  ],
  vms: [
    {
      name: "waf-a",
      stage: "prod",
      ip: "192.0.2.10",
      base: "v1.4.0 ({{server.WAF_BASE}})",
      load_balancer: "192.0.2.5",
      resources: 2,
      gaps: [],
    },
    {
      name: "waf-b",
      stage: "prod",
      ip: "192.0.2.11",
      base: "v1.3.2",
      load_balancer: "192.0.2.5",
      resources: 2,
      gaps: ["La version de base est en retard."],
    },
    { name: "waf-preprod-a", stage: "preprod", ip: "192.0.2.20", base: "inconnue", resources: 1, gaps: [] },
  ],
  other_gaps: ["Une ressource Coolify ne correspond à aucune app."],
  errors: ["Variables d'équipe illisibles"],
});

const events = (secops: boolean, page: number) =>
  Array.from({ length: 4 }, (_, i) => ({
    timestamp: minutesAgo(page * 60 + i * 11),
    app: "potager-api",
    client_ip: `192.0.2.${10 + i}`,
    method: i % 2 ? "GET" : "POST",
    path: i % 2 ? "/recherche" : "/api/parcelles/commentaires",
    status: i === 3 ? 200 : 403,
    blocked: i !== 3,
    rules: [
      {
        id: 942100,
        message: "SQL Injection Attack Detected via libinjection",
        field: i % 2 ? "ARGS:q" : "ARGS:commentaire",
        excerpt: secops ? "1' OR '1'='1" : null,
      },
    ],
  }));

const history = (): MockHistoryEntry[] => [
  {
    timestamp: minutesAgo(35),
    source: "obs-console",
    actor: "sacha",
    action: "source.connect",
    startup: "potager",
    target: "potager-api",
    result: "success",
    revertible: false,
  },
  {
    timestamp: minutesAgo(50),
    source: "obs-console",
    actor: "sacha",
    action: "ceiling.set",
    startup: "potager",
    target: "potager",
    result: "success",
    commit: "a".repeat(40),
    revertible: true,
  },
  {
    timestamp: minutesAgo(70),
    source: "obs-console",
    actor: "camille",
    action: "alias.set",
    startup: null,
    target: "jardins",
    result: "success",
    commit: "c".repeat(40),
    revertible: true,
  },
  {
    timestamp: minutesAgo(95),
    source: "obs-console",
    actor: "sacha",
    action: "recipient.delete",
    startup: "potager",
    target: "Produit",
    result: "success",
    commit: "d".repeat(40),
    revertible: true,
  },
  {
    timestamp: minutesAgo(120),
    source: "obs-console",
    actor: "sacha",
    action: "alert.delete",
    startup: "potager",
    target: "Latence recherche",
    result: "success",
    commit: "e".repeat(40),
    revertible: true,
  },
  {
    timestamp: minutesAgo(130),
    source: "obs-console",
    actor: "camille",
    action: "platform.connect",
    startup: "potager",
    target: "serre",
    result: "success",
    commit: "f".repeat(40),
    revertible: false,
  },
  {
    timestamp: minutesAgo(150),
    source: "obs-console",
    actor: "camille",
    action: "ceiling.set",
    startup: "potager",
    target: "potager",
    result: "success",
    commit: "b".repeat(40),
    revertible: true,
  },
  {
    timestamp: minutesAgo(180),
    source: "obs-console",
    actor: "camille",
    action: "ceiling.set",
    startup: "potager",
    target: "potager",
    result: "success",
    commit: "9".repeat(40),
    revertible: true,
  },
  {
    timestamp: minutesAgo(190),
    source: "waf-ops",
    actor: "camille",
    action: "deployer",
    startup: "potager",
    target: "waf-potager-api",
    result: "failure",
    details: "La VM n'a pas répondu dans le délai.",
    revertible: false,
  },
  {
    timestamp: minutesAgo(1500),
    source: "obs-console",
    actor: "noa",
    action: "source.disconnect",
    startup: "boussole",
    target: "boussole",
    result: "denied",
    error_code: "forbidden",
    revertible: false,
  },
  {
    timestamp: minutesAgo(4000),
    source: "waf-ops",
    actor: "camille",
    action: "nouvelle.action",
    startup: null,
    target: "",
    result: "interrupted",
    revertible: false,
  },
  {
    timestamp: minutesAgo(5000),
    source: "waf-ops",
    actor: "camille",
    action: "provision",
    startup: "potager",
    target: "waf-potager-api",
    result: "success",
    revertible: false,
  },
];

const names = () => [
  { name: "atelier", sources: ["logs"], startups: [], match: "new" },
  { name: "bibliotheque", sources: ["logs", "waf"], startups: ["bibliotheque"], match: "same_name" },
  { name: "boussole-prod", sources: ["logs"], startups: ["boussole"], match: "same_name" },
  { name: "jardins", sources: [], startups: ["boussole", "potager"], match: "alias" },
  { name: "outils-internes", sources: [], startups: [], match: "unassigned" },
  { name: "plantations", sources: ["logs"], startups: ["potager"], match: "alias" },
  { name: "potager", sources: ["logs", "autre"], startups: ["potager"], match: "autre" },
];

const platforms = (): MockPlatform[] => [
  {
    platform: "coolify",
    target: "hote-marelle",
    startup: "marelle",
    status: "connected",
    connected_at: minutesAgo(9_000),
    last_line_at: minutesAgo(1),
  },
  {
    platform: "scaleway",
    target: "Potager Serverless",
    region: "fr-par",
    startup: "potager",
    status: "silent",
    connected_at: minutesAgo(20_000),
    last_line_at: minutesAgo(3_000),
  },
  {
    platform: "scaleway",
    target: "Potager Serverless",
    region: "nl-ams",
    startup: "potager",
    status: "waiting",
    connected_at: minutesAgo(30),
    last_line_at: null,
  },
];

const infraAlerts = (): MockInfraAlert[] => [
  {
    name: "DisquePresquePlein",
    editable: true,
    state: "firing",
    since: minutesAgo(95),
    muted_until: null,
    settings: {
      threshold: 0.15,
      for: "10m",
      severity: "critical",
      message: "Disque de {{ $labels.vm }} plein à {{ $value | humanizePercentage }}",
      runbook: "Supprimer les fichiers temporaires.\nAgrandir le volume si besoin.",
      query: "disk_free_ratio < 0.15",
    },
  },
  {
    name: "ServiceInjoignable",
    editable: true,
    state: "ok",
    muted_until: null,
    settings: {
      threshold: null,
      for: "1h",
      severity: "warning",
      message: "Un service ne répond plus.",
      runbook: "Consulter les journaux du service.",
      query: "up == 0",
    },
  },
  {
    name: "MemoireSaturee",
    editable: true,
    state: "pending",
    since: minutesAgo(3),
    muted_until: new Date(Date.now() + 3 * 60 * 60_000).toISOString(),
    settings: {
      threshold: 90,
      for: "5m",
      severity: "warning",
      message: "La mémoire d'une machine est presque pleine.",
      runbook: "",
      query: "memory_used_percent > 90",
    },
  },
  {
    name: "CertificatExpire",
    editable: true,
    state: "unknown",
    muted_until: null,
    settings: {
      threshold: 14,
      for: "1h",
      severity: "warning",
      message: "Un certificat expire bientôt.",
      runbook: "Renouveler le certificat.",
      query: "certificate_days_left < 14",
    },
  },
  {
    name: "Watchdog",
    editable: false,
    state: "firing",
    since: minutesAgo(9_000),
    muted_until: null,
    settings: {
      threshold: null,
      for: "0s",
      severity: "none",
      message: "Alerte toujours active : son silence révèle une panne.",
      runbook: "",
      query: "vector(1)",
    },
  },
];

const allCeilings = (): MockCeiling[] => [
  { startup: "bibliotheque", tier: 5_000, max_tier: 5_000, current_rate: 0 },
  { startup: "boussole", tier: 15_000, max_tier: 30_000, current_rate: 15_000 },
  { startup: "potager", tier: 5_000, max_tier: 15_000, current_rate: 4_210 },
];

const ceilings = (): MockCeiling[] =>
  OUTAGE === "ceilings" ? allCeilings().map((c) => ({ ...c, current_rate: null })) : allCeilings();

const state = {
  history: history(),
  wafs: wafs(),
  apps: apps(),
  names: names(),
  platforms: OUTAGE === "platforms" ? [] : platforms(),
  infraAlerts: infraAlerts(),
  ceilings: ceilings(),
  alerts: OUTAGE === "alerts" ? [] : mockAlerts(),
  recipients: OUTAGE === "alerts" ? [] : mockRecipients(),
  pushSubscriptions: OUTAGE === "push" ? [] : mockPushSubscriptions(),
};

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const requestId = String(req.headers["x-request-id"] ?? "");
  const respond = (status: number, body: unknown) => {
    setTimeout(() => {
      res.writeHead(status, { "content-type": status < 400 ? "application/json" : "application/problem+json" });
      res.end(JSON.stringify(body));
    }, LATENCY_MS);
  };
  const reply = ({ status, body }: Reply) =>
    respond(status, status < 400 ? body : { ...(body as object), request_id: requestId });
  const fail = (status: number, code: string) => respond(status, { title: code, status, code, request_id: requestId });

  const isWaf = url.pathname === "/v1/wafs";
  if ((OUTAGE === "obs" && !isWaf && url.pathname !== "/v1/me") || (OUTAGE === "waf" && isWaf)) {
    req.socket.destroy();
    return;
  }

  const session = /_oauth2_proxy_gh=(\w+)/.exec(req.headers.cookie ?? "")?.[1] ?? "";
  const me = ACCOUNTS[session];
  if (!me) return fail(401, "not_connected");
  if (url.pathname === "/v1/me") return respond(200, me);
  if (me.role !== "secops" && me.role !== "team") return fail(403, "forbidden");

  const visible = (x: { startup: string | null }) =>
    me.role === "secops" || (x.startup !== null && me.startups.includes(x.startup));

  if (req.method === "POST") {
    const body = (await json(req)) as never;
    if (url.pathname === "/v1/plans") return reply(createPlan(body, me, state));
    if (url.pathname === "/v1/operations") return reply(startOperation(body, me));
    if (url.pathname === "/v1/checks/log-line") return reply(checkLogLine(body));
    if (url.pathname === "/v1/checks/waf-app") return reply(checkWafApp(body, me));
    const revealedId = /^\/v1\/operations\/([^/]+)\/credential$/.exec(url.pathname)?.[1];
    if (revealedId) return reply(revealCredential(revealedId, me));
    return fail(404, "not_found");
  }
  const operationId = /^\/v1\/operations\/([^/]+)$/.exec(url.pathname)?.[1];
  if (operationId) return reply(getOperation(operationId, me));

  switch (url.pathname) {
    case "/v1/apps":
      return respond(200, { items: state.apps.filter(visible) });
    case "/v1/scalingo/apps": {
      const names = SCALINGO_APPS[url.searchParams.get("region") ?? ""];
      if (!names) return reply(invalid("region", "Cette région n'existe pas."));
      const items = names.map((name) => {
        const tracked = state.apps.find((app) => app.name === name && app.region === url.searchParams.get("region"));
        const connected = tracked !== undefined && tracked.source.status !== "disconnected";
        const owners = tracked?.startup ? [tracked.startup] : ownersOf(name);
        const startups = me.role === "secops" ? owners : owners.filter((startup) => me.startups.includes(startup));
        return { name, startups, connected };
      });
      return respond(200, { items: items.filter((item) => me.role === "secops" || item.startups.length > 0) });
    }
    case "/v1/wafs": {
      const items = state.wafs.filter(visible);
      const checked_at = minutesAgo(4);
      if (me.role === "secops") return respond(200, { checked_at, items, fleet: fleet() });
      return respond(200, { checked_at, items: items.map(({ details: _, ...waf }) => waf) });
    }
    case "/v1/names":
      return me.role === "secops" ? respond(200, { items: state.names }) : fail(403, "forbidden");
    case "/v1/infra-alerts":
      return me.role === "secops" ? respond(200, { items: state.infraAlerts }) : fail(403, "forbidden");
    case "/v1/ceilings":
      return respond(200, { tiers: TIERS, items: state.ceilings.filter(visible) });
    case "/v1/alerts":
      return respond(200, { items: state.alerts.filter(visible) });
    case "/v1/recipients":
      return respond(200, { items: state.recipients.filter(visible).map((r) => recipientView(r, state.alerts)) });
    case "/v1/push-key":
      return OUTAGE === "push"
        ? reply(problem(503, "upstream_unavailable", PUSH_OUT_OF_SERVICE))
        : respond(200, { public_key: PUSH_PUBLIC_KEY });
    case "/v1/push-subscriptions":
      return respond(200, { items: state.pushSubscriptions.filter((s) => s.user === me.user).map(pushView) });
    case "/v1/platforms": {
      if (me.role !== "secops") return fail(403, "forbidden");
      const key = (p: MockPlatform) => `${p.platform}/${p.target}`;
      return respond(200, { items: state.platforms.toSorted((a, b) => key(a).localeCompare(key(b))) });
    }
    case "/v1/history": {
      const isLastPage = url.searchParams.has("cursor");
      return respond(200, {
        items: state.history.filter((entry) => visible(entry) && (entry.source === "waf-ops") === isLastPage),
        next_cursor: isLastPage ? null : "next",
      });
    }
    case "/v1/waf-logs": {
      const waf = state.wafs.find((w) => w.app === url.searchParams.get("app"));
      if (!waf || !visible(waf)) return fail(404, "not_found");
      if (waf.app !== "potager-api") return respond(200, { items: [], next_cursor: null });
      const isLastPage = url.searchParams.has("cursor");
      return respond(200, {
        items: events(me.role === "secops", isLastPage ? 1 : 0),
        next_cursor: isLastPage ? null : "next",
      });
    }
    default:
      return fail(404, "not_found");
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Mock API on http://127.0.0.1:${PORT}`));
