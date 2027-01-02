import { randomUUID } from "node:crypto";
import { type AlertParams, draftAlert, draftRecipient, type MockAlert, type MockRecipient } from "./mock-alerts.ts";
import { draftPush, type MockPush, type PushParams } from "./mock-push.ts";
import { added, type Change, type Draft, invalid, type Json, problem, type Reply, removed } from "./mock-replies.ts";
import { draftRollback, type MockHistoryEntry } from "./mock-rollback.ts";

type Account = { user: string; role: string; startups: string[] };
type MockApp = { name: string; startup: string | null; platform: string; region?: string; source: Json };
type MockName = { name: string; sources: string[]; startups: string[]; match: string };
export type MockPlatform = {
  platform: string;
  target: string;
  region?: string;
  startup: string;
  status: string;
  connected_at: string;
  last_line_at: string | null;
};
type MockWaf = {
  app: string;
  live: boolean;
  instances: { vm: string }[];
  gaps: string[];
  details?: { platform: string; lock: string };
};
type InfraAlertSettings = {
  threshold: number | null;
  for: string;
  severity: string;
  message: string;
  runbook: string;
  query: string;
};
export type MockInfraAlert = {
  name: string;
  editable: boolean;
  state: string;
  since?: string;
  muted_until: string | null;
  settings: InfraAlertSettings;
};
export type MockCeiling = { startup: string; tier: number; max_tier: number; current_rate: number | null };
type State = {
  history: MockHistoryEntry[];
  wafs: MockWaf[];
  apps: MockApp[];
  names: MockName[];
  platforms: MockPlatform[];
  infraAlerts: MockInfraAlert[];
  ceilings: MockCeiling[];
  alerts: MockAlert[];
  recipients: MockRecipient[];
  pushSubscriptions: MockPush[];
};

type Request = {
  action: string;
  startup: string | null;
  target: string;
  params?: {
    startups?: string[];
    region?: string;
    platform?: string;
    vm?: string;
    force?: boolean;
    url?: string;
    hours?: number;
    tier?: number;
  } & Partial<InfraAlertSettings> &
    AlertParams &
    PushParams;
};
type StoredPlan = Request & Draft & { id: string; owner: string; operationId?: string };
type StoredOperation = { plan: StoredPlan; id: string; startedAt: number; applied: boolean; revealed: boolean };

const STEP_MS = 1_200;
const CREDENTIAL_MS = 15 * 60_000;
const SCALEWAY_REGIONS = ["fr-par", "nl-ams", "pl-waw", "it-mil"];
const STARTUPS = ["bibliotheque", "boussole", "marelle", "potager"];
export const SCALINGO_APPS: Record<string, string[]> = {
  "osc-fr1": [
    "atelier-front",
    "boussole-api",
    "boussole-worker",
    "essai-sans-equipe",
    "potager-api",
    "potager-fail",
    "potager-preprod",
    "potager-worker",
  ],
  "osc-secnum-fr1": ["bibliotheque-api", "boussole-secnum"],
};
const SHARED_ALIASES: Record<string, string[]> = { atelier: ["boussole", "potager"] };
export const ownersOf = (name: string) => {
  const alias = name.replace(/-.*/, "");
  return SHARED_ALIASES[alias] ?? STARTUPS.filter((s) => s === alias);
};
const VALID_NAME = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const plans = new Map<string, StoredPlan>();
const operations = new Map<string, StoredOperation>();
const upstreams = new Set<string>();

const REQUIRED_LOG_FIELDS = ["timestamp", "level", "message", "logger"];

export function checkLogLine({ line }: { line: string }): Reply {
  if (!line) return invalid("line", "La ligne est vide.");
  if (line.includes("\n")) return invalid("line", "Collez une seule ligne.");
  const problems: { field: string | null; message: string }[] = [];
  try {
    const log = JSON.parse(line) as Json;
    for (const field of REQUIRED_LOG_FIELDS) {
      if (!log[field]) problems.push({ field, message: "Champ obligatoire absent." });
    }
    if (String(log.message).includes("@")) {
      problems.push({ field: "message", message: "Adresse mail interdite." });
      problems.push({ field: "message", message: "Jeton interdit." });
    }
  } catch {
    problems.push({ field: null, message: "La ligne n'est pas un objet JSON." });
  }
  return { status: 200, body: { status: problems.length ? "not_conform" : "conform", problems } };
}

const HOUR_MS = 60 * 60 * 1000;
const SETTING_LABELS: Record<keyof InfraAlertSettings, string> = {
  threshold: "Seuil",
  query: "Requête",
  for: "Durée",
  severity: "Gravité",
  message: "Message",
  runbook: "Marche à suivre",
};
const COMPARISON = /(?<=[^<>=!](?:<=|>=|<|>)\s*)-?[0-9.]+(?=\s*$)/;
const UNIT_SECONDS: Record<string, number> = { s: 1, m: 60, h: 3_600, d: 86_400 };
const seconds = (duration: string) => Number.parseInt(duration, 10) * (UNIT_SECONDS[duration.slice(-1)] ?? 0);

function thresholdOf(query: string): number | null {
  const found = /\b(and|or|unless)\b/.test(query) ? null : query.match(COMPARISON);
  return found ? Number(found[0]) : null;
}

function draftInfraAlertUpdate(alert: MockInfraAlert, params: InfraAlertSettings): Draft | Reply {
  for (const [key, max] of [
    ["message", 1_024],
    ["runbook", 4_096],
    ["query", 4_096],
  ] as const) {
    if (!params[key].trim()) return invalid(`params.${key}`, `Ce champ est obligatoire, ${max} caractères au plus.`);
  }
  if (process.env.OUTAGE === "infra-alerts") {
    return problem(503, "upstream_unavailable", {
      detail: "La modification des alertes n'est pas encore en service.",
    });
  }
  if (params.query.includes("(((")) {
    return invalid("params.query", "Prometheus refuse la requête : parenthèse non fermée");
  }
  if (params.message.includes("{{{")) return invalid("params", "promtool refuse la règle : gabarit incorrect");

  const { settings } = alert;
  const want = { ...params, for: seconds(params.for) === seconds(settings.for) ? settings.for : params.for };
  const [before, now] = [thresholdOf(settings.query), thresholdOf(want.query)];
  if (params.threshold !== null && params.threshold !== now) {
    if (now === null) {
      return invalid("params.threshold", "Cette requête n'a pas de seuil unique. Modifiez la requête.");
    }
    if (params.threshold !== before) {
      if (before !== now) {
        return invalid("params.threshold", "Le seuil et la requête donnent deux valeurs différentes.");
      }
      want.query = want.query.replace(COMPARISON, String(params.threshold));
    }
  }
  want.threshold = thresholdOf(want.query);

  const hasNewThreshold = before !== null && want.threshold !== null && before !== want.threshold;
  const expected = hasNewThreshold ? settings.query.replace(COMPARISON, String(want.threshold)) : settings.query;
  const changed = (Object.keys(SETTING_LABELS) as (keyof InfraAlertSettings)[]).filter((key) => {
    if (key === "threshold") return hasNewThreshold;
    return want[key] !== (key === "query" ? expected : settings[key]);
  });
  if (changed.length === 0) return problem(409, "no_change", { detail: "L'alerte a déjà ces réglages." });
  return {
    changes: changed.map((key) => ({
      label: SETTING_LABELS[key],
      before: String(settings[key]),
      after: String(want[key]),
    })),
    notes:
      alert.state === "firing"
        ? ["Séries qui déclencheraient l'alerte maintenant : 2.", '{vm="vm-demo-1"}', '{vm="vm-demo-2"}']
        : ["Aucune série ne déclencherait l'alerte maintenant."],
    confirmation: null,
    steps: ["Commit", "Fichier de règles", "Chargement par Prometheus"],
    apply: () => {
      alert.settings = want;
      alert.state = "unknown";
      delete alert.since;
    },
  };
}

function draftInfraAlert({ action, target, params = {} }: Request, state: State): Draft | Reply {
  const alert = state.infraAlerts.find((a) => a.name === target);
  if (!alert) return problem(404, "not_found", { detail: "Aucune alerte ne porte ce nom." });
  if (!alert.editable) return invalid("target", "Cette alerte ne se modifie pas.");
  if (action === "infra_alert.update") return draftInfraAlertUpdate(alert, params as InfraAlertSettings);

  const plan = { notes: [] as string[], confirmation: null, steps: ["Silence dans Alertmanager"] };
  if (action === "infra_alert.mute") {
    const until = new Date(Date.now() + (params.hours ?? 1) * HOUR_MS).toISOString();
    return {
      ...plan,
      changes: [added("Coupure", `${params.hours} h`)],
      notes: alert.muted_until
        ? ["Cette alerte est déjà coupée. La nouvelle durée part de maintenant et remplace l'ancienne."]
        : [],
      apply: () => {
        alert.muted_until = until;
      },
    };
  }
  if (action !== "infra_alert.unmute") return invalid("action", "Cette action n'existe pas.");
  if (!alert.muted_until) return problem(409, "no_change", { detail: "Cette alerte n'est pas coupée." });
  return {
    ...plan,
    changes: [removed("Coupure", "en cours")],
    apply: () => {
      alert.muted_until = null;
    },
  };
}

export const TIERS = [5_000, 15_000, 30_000];

function draftCeiling({ action, startup, target, params }: Request, state: State): Draft | Reply {
  const ceiling = state.ceilings.find((c) => c.startup === target);
  const tier = params?.tier ?? 0;
  if (!ceiling || startup !== target) return problem(404, "not_found");
  if (!TIERS.includes(tier)) return invalid("params.tier", `Un palier parmi [${TIERS.join(" ")}] est attendu.`);
  if (process.env.OUTAGE === "ceilings") {
    return problem(503, "upstream_unavailable", {
      detail: "Le réglage des plafonds n'est pas encore en service.",
    });
  }
  const isMax = action === "ceiling.set_max";
  if (!isMax && tier > ceiling.max_tier) {
    return invalid("params.tier", `Le maximum de la startup est de ${ceiling.max_tier} lignes par minute.`);
  }
  if (tier === (isMax ? ceiling.max_tier : ceiling.tier)) {
    return problem(409, "no_change", { detail: "Ce palier est déjà en place." });
  }
  const change = (label: string, before: number): Change => ({ label, before: String(before), after: String(tier) });
  const lowers = isMax && tier < ceiling.tier;
  return {
    changes: [
      ...(isMax ? [change("maximum", ceiling.max_tier)] : []),
      ...(!isMax || lowers ? [change("palier", ceiling.tier)] : []),
    ],
    notes: [],
    confirmation: null,
    steps: ["Commit", "Table de Vector"],
    apply: () => {
      if (isMax) ceiling.max_tier = tier;
      if (!isMax || lowers) ceiling.tier = tier;
    },
  };
}

function draft(request: Request, me: Account, state: State): Draft | Reply {
  const { action, startup, target } = request;
  const app = state.apps.find((a) => a.name === target);
  const name = state.names.find((n) => n.name === target);

  if (action === "source.connect" || action === "source.disconnect") {
    if (!startup) return invalid("startup", "La startup est obligatoire.");
    if (!STARTUPS.includes(startup)) return invalid("startup", "Cette startup n'existe pas.");
    if (me.role !== "secops" && !me.startups.includes(startup)) return problem(403, "forbidden");
    if (!VALID_NAME.test(target)) {
      return invalid("target", "Nom invalide : minuscules, chiffres et tirets seulement.");
    }
  } else if (action === "platform.connect" || action === "platform.disconnect") {
    if (me.role !== "secops") return problem(403, "forbidden");
    return draftPlatform(request, state);
  } else if (action.startsWith("waf.")) {
    if (me.role !== "secops") return problem(403, "forbidden");
    return draftWaf(request, state);
  } else if (action.startsWith("infra_alert.")) {
    if (me.role !== "secops") return problem(403, "forbidden");
    return draftInfraAlert(request, state);
  } else if (action === "ceiling.set" || action === "ceiling.set_max") {
    const isAllowed = me.role === "secops" || (action === "ceiling.set" && me.startups.includes(target));
    return isAllowed ? draftCeiling(request, state) : problem(403, "forbidden");
  } else if (action.startsWith("alert.") || action.startsWith("recipient.")) {
    if (me.role !== "secops" && !me.startups.includes(startup ?? "")) return problem(403, "forbidden");
    return action.startsWith("alert.") ? draftAlert(request, state) : draftRecipient(request, state);
  } else if (action.startsWith("push.")) {
    const isAllowed = me.role === "secops" || (startup !== null && me.startups.includes(startup));
    return isAllowed ? draftPush(request, me.user, state.pushSubscriptions) : problem(403, "forbidden");
  } else if (action === "config.rollback") {
    if (me.role !== "secops") return problem(403, "forbidden");
    return draftRollback(target, me.user, state);
  } else if (action === "alias.set" || action === "alias.delete") {
    if (me.role !== "secops") return problem(403, "forbidden");
  }

  switch (action) {
    case "source.connect": {
      if (target.startsWith("unknown")) {
        return invalid("target", "Aucune app Scalingo accessible ne porte ce nom.");
      }
      if (app && app.source.status !== "disconnected") {
        return problem(409, "no_change", { detail: "Cette app est déjà branchée." });
      }
      const region = request.params?.region;
      if (!app && !region) return invalid("region", "La région est obligatoire.");
      if (region && !SCALINGO_APPS[region]) return invalid("region", "Cette région n'existe pas.");
      if (app?.region && region && app.region !== region) {
        return invalid("region", "Cette app est suivie dans une autre région.");
      }
      const owners = app ? [app.startup] : ownersOf(target);
      if (!owners.includes(startup as string) && me.role !== "secops") {
        return problem(404, "not_found", {
          detail: "Cette app n'est pas rattachée à la startup. Demandez à secops de la rattacher.",
        });
      }
      return {
        changes: [
          ...(app
            ? []
            : [
                added("App suivie", target),
                added("Plateforme", `scalingo/${region}`),
                added("Rattachement", String(startup)),
              ]),
          added("Compte de dépôt des logs", target),
          added("Drain Scalingo", "logs.example.org"),
        ],
        notes: owners.length
          ? []
          : [`Le nom de l'app ne correspond à aucune startup. Elle sera rattachée à ${startup}.`],
        confirmation: null,
        steps: [
          "Contrôle des valeurs",
          "Lecture des drains",
          "Fichiers de la stack",
          "Drain Scalingo",
          "Première requête",
        ],
        apply: () => {
          const source = { status: "connected", last_line_at: new Date().toISOString() };
          if (app) app.source = source;
          else {
            const conformity = { status: "no_logs", problems: [] };
            state.apps.push({ name: target, startup, platform: "scalingo", region, source, conformity } as MockApp);
          }
        },
      };
    }
    case "source.disconnect":
      if (!app || app.startup !== startup) return problem(404, "not_found");
      return {
        changes: [
          removed("Drain Scalingo", "logs.example.org"),
          removed("Compte de dépôt des logs", target),
          removed("App suivie", target),
        ],
        notes: ["Les logs de cette app n'arriveront plus dans la stack.", "secops reçoit un message dans Teams."],
        confirmation: target,
        steps: ["Contrôle des valeurs", "Drain Scalingo", "Fichiers de la stack", "Message à secops"],
        apply: () => {
          state.apps.splice(state.apps.indexOf(app), 1);
        },
      };
    case "alias.set": {
      const startups = request.params?.startups ?? [];
      if (startups.length === 0) return invalid("params.startups", "Au moins une startup est obligatoire.");
      const unknown = startups.find((s) => !STARTUPS.includes(s));
      if (unknown) return invalid("params.startups", `"${unknown}" n'a pas d'équipe -admin sur GitHub.`);
      if (!name) return problem(404, "not_found");
      const before = name.startups.join(", ");
      const after = startups.join(", ");
      if (before === after) return problem(409, "no_change", { detail: "Cet alias a déjà ces startups." });
      return {
        changes: [{ label: "Startups rattachées", before: before || null, after }],
        notes: [],
        confirmation: target,
        steps: ["Contrôle de la table", "Commit"],
        apply: () => Object.assign(name, { startups, match: "alias" }),
      };
    }
    case "alias.delete":
      if (name?.match !== "alias") return problem(404, "not_found", { detail: "Cet alias n'existe pas." });
      return {
        changes: [removed("Startups rattachées", name.startups.join(", "))],
        notes: [],
        confirmation: target,
        steps: ["Contrôle de la table", "Commit"],
        apply: () => Object.assign(name, { startups: [], match: "new" }),
      };
    default:
      return problem(422, "invalid_params");
  }
}

function draftPlatform({ action, startup, target, params }: Request, state: State): Draft | Reply {
  if (process.env.OUTAGE === "platforms") {
    return problem(503, "upstream_unavailable", {
      detail: "La réception des plateformes n'est pas encore en service.",
    });
  }
  const { platform = "", region } = params ?? {};
  if (!startup || !STARTUPS.includes(startup)) return invalid("startup", "Cette startup n'existe pas.");
  if (!target || target.length > 128) return invalid("target", "Le nom est obligatoire.");
  if (platform !== "coolify" && platform !== "scaleway") return invalid("platform", "Plateforme inconnue.");
  if (platform === "coolify" ? region !== undefined : !SCALEWAY_REGIONS.includes(region ?? "")) {
    return invalid("region", "Région incorrecte.");
  }
  const existing = state.platforms.find((p) => p.platform === platform && p.target === target && p.region === region);
  const coolify = platform === "coolify";
  const changes = (change: typeof added) => [
    change(coolify ? "Hôte Coolify" : "Projet Scaleway", target),
    ...(region ? [change("Région", region)] : []),
    change("Startup", startup),
  ];
  const steps = ["Verrou", "Contrôle des écarts", "Fichiers de la stack", "Prise en compte", "Commit"];

  if (action === "platform.disconnect") {
    if (existing?.startup !== startup) return problem(404, "not_found");
    return {
      changes: changes(removed),
      notes: [
        "L'identifiant d'envoi est révoqué. Les logs déjà reçus sont conservés.",
        coolify
          ? "L'agent Vector reste à retirer de l'hôte."
          : "L'export Cockpit reste à supprimer dans la console Scaleway.",
      ],
      confirmation: target,
      steps,
      apply: () => {
        state.platforms.splice(state.platforms.indexOf(existing), 1);
      },
    };
  }
  if (existing) return problem(409, "no_change", { detail: "Cette branche est déjà connectée." });
  const owners = ownersOf(target);
  return {
    changes: changes(added),
    notes: [
      "L'identifiant d'envoi se lit une seule fois, dans les 15 minutes qui suivent l'opération.",
      coolify
        ? "L'agent Vector reste à installer sur l'hôte."
        : "L'export Cockpit reste à créer dans la console Scaleway.",
      ...(owners.length && !owners.includes(startup)
        ? [`Le nom rattache cette branche à ${owners.join(", ")}. Les logs iront à ${startup}.`]
        : []),
    ],
    confirmation: null,
    steps: [...steps, "Identifiant d'envoi"],
    apply: () => {
      const connected_at = new Date().toISOString();
      state.platforms.push({ platform, target, region, startup, status: "waiting", connected_at, last_line_at: null });
    },
  };
}

function draftWaf({ action, target, params }: Request, state: State): Draft | Reply {
  const { vm = "", force, url } = params ?? {};
  if (action === "waf.set_upstream" || action === "waf.lock") return draftWafVariable(action, target, url, state);
  if (!vm || vm.length > 32) return invalid("vm", "requis, 32 caractères au plus");
  const waf = state.wafs.find((w) => w.app === target);
  if (!waf) return problem(404, "not_found", { detail: "App absente de l'inventaire." });
  if (!waf.instances.some((instance) => instance.vm === vm)) return invalid("vm", "VM inconnue");
  if (action === "waf.check") {
    return {
      changes: [added("Contrôle hors trafic", `${target}-${vm}`)],
      notes: [
        waf.live
          ? "Le contrôle envoie une requête ordinaire et une attaque de test à la VM, sans passer par le DNS."
          : "L'app n'est pas en service : le certificat et l'attaque de test ne sont pas contrôlés.",
      ],
      confirmation: null,
      steps: ["État du conteneur", "Certificat", "Requête ordinaire", "Attaque canonique"],
      skipped: waf.live
        ? {}
        : {
            Certificat: "délivré après la bascule DNS",
            "Attaque canonique": "vérifiable après la mise en service",
          },
      apply: () => {},
    };
  }
  if (action === "waf.deploy") {
    if (typeof force !== "boolean") return invalid("force", "requis");
    return {
      changes: [added("Déploiement", `${target}-${vm}`), added("Build forcé", force ? "oui" : "non")],
      notes: [],
      confirmation: target,
      steps: ["Mise en file du déploiement"],
      apply: () => {},
    };
  }
  if (waf.gaps.length === 0) {
    return problem(409, "no_change", { detail: `${target} est conforme à l'inventaire.` });
  }
  return {
    changes: [added("Ressource Coolify", `${target}-${vm}`), added("Variable BACKEND_URL", "définie")],
    notes: ["Le provision ne déploie pas : lancer ensuite le premier déploiement."],
    confirmation: target,
    steps: ["Provision dans Coolify"],
    apply: () => {
      waf.gaps = [];
    },
  };
}

function draftWafVariable(action: string, target: string, url: string | undefined, state: State): Draft | Reply {
  const waf = state.wafs.find((w) => w.app === target);
  if (!waf) return problem(404, "not_found", { detail: "App absente de l'inventaire." });
  const isLock = action === "waf.lock";
  if (isLock && waf.details?.platform !== "scalingo") {
    return invalid("target", "le verrouillage ne concerne que les apps Scalingo");
  }
  if (isLock && !waf.live) return invalid("target", "app pas encore en service (live: false)");
  if (!isLock && !url?.startsWith("https://")) return invalid("url", "origine refusée pour la plateforme");

  const key = `${isLock ? "LOCK" : "UPSTREAM"}_${target.replaceAll("-", "_").toUpperCase()}`;
  if (isLock ? waf.details?.lock === "set" : upstreams.has(target)) {
    return problem(409, "no_change", {
      detail: `la variable d'équipe ${key} existe déjà, sa valeur se modifie dans Coolify`,
    });
  }
  return {
    changes: [added(`Variable d'équipe ${key}`, "créée")],
    notes: isLock ? ["L'audit horaire vérifie ensuite que le firewall Scalingo n'admet que les WAF."] : [],
    confirmation: null,
    steps: ["Enregistrement de la variable", "Relecture de la variable"],
    apply: () => {
      if (!isLock) upstreams.add(target);
      else if (waf.details) waf.details.lock = "set";
    },
  };
}

type WafApp = {
  app: string;
  stage: string;
  platform?: string;
  repo: string;
  branch: string;
  hosts: string[];
  canonical?: string;
  edge?: string;
  edge_zones?: string[];
  host_header?: string;
};

export function checkWafApp(request: WafApp, me: Account): Reply {
  const { app, stage, platform, repo, branch, hosts, canonical, edge, edge_zones = [], host_header } = request;
  if (me.role !== "secops") return problem(403, "forbidden");
  const messages = [
    ...(VALID_NAME.test(app) ? [] : ["app : minuscules, chiffres et tirets seulement"]),
    ...(platform === "scalingo" ? [] : ["platform : valeurs attendues : scalingo"]),
    ...hosts.filter((host) => !host.includes(".")).map((host) => `hosts : ${host} n'est pas un domaine`),
    ...(canonical && !hosts.includes(canonical) ? [`canonical : ${canonical} absent des domaines de l'app`] : []),
    ...(edge_zones.length > 0 && edge !== "cloudflare" ? ["edge_zones : seulement pour edge cloudflare"] : []),
    ...edge_zones
      .filter((zone) => !hosts.some((host) => host === zone || host.endsWith(`.${zone}`)))
      .map((zone) => `edge_zones : zone ${zone} sans domaine de l'app`),
  ];
  if (messages.length > 0) return { status: 200, body: { valid: false, messages, block: null } };

  const lines = [
    `  ${app}:`,
    `    stage: ${stage}`,
    `    repo: ${repo}`,
    `    branch: ${branch}`,
    `    hosts: [${hosts.join(", ")}]`,
    ...(canonical ? [`    canonical: ${canonical}`] : []),
    ...(edge ? [`    edge: ${edge}`] : []),
    ...(edge_zones.length > 0 ? [`    edge_zones: [${edge_zones.join(", ")}]`] : []),
    ...(host_header === "upstream" ? ["    host_header: upstream"] : []),
  ];
  const suffix = app.toUpperCase().replaceAll("-", "_");
  const vms = (stage === "prod" ? ["waf-a", "waf-b"] : ["waf-preprod"]).map((name, i) => ({
    name,
    ip: `192.0.2.${i + 10}`,
    resource: `waf-${app}-${name}`,
  }));
  const body = {
    valid: true,
    messages,
    block: `${lines.join("\n")}\n`,
    inventory_url: "https://github.com/example/waf/edit/main/inventory.yaml",
    env_suffix: suffix,
    files: [
      { path: "waf/Dockerfile", content: "FROM example/waf-base:1\nCOPY waf.yaml /etc/waf/\n" },
      { path: "waf/waf.yaml", content: "rate_limit: 100\n" },
      { path: ".github/workflows/waf-lint.yml", content: "name: waf-lint\non: pull_request\n" },
    ],
    vms,
    dns: hosts.map((host) => ({
      host,
      type: "A",
      value: vms.map((vm) => vm.ip).join(", "),
      cloudflare: edge === "cloudflare" ? "proxy activé" : "DNS seul",
    })),
    next_steps: [
      `Saisir UPSTREAM_${suffix} dans Coolify.`,
      "Fusionner la PR d'inventaire, puis créer le WAF sur chaque VM.",
      "Déployer le WAF, puis poser le DNS.",
    ],
    changelog: vms.map((vm) => ({ path: `vm/${vm.name}/CHANGELOG.md`, text: `- Ajout de ${vm.resource}.\n` })),
  };
  return { status: 200, body };
}

export function createPlan(request: Request, me: Account, state: State): Reply {
  const result = draft(request, me, state);
  if ("status" in result) return result;
  const id = randomUUID();
  plans.set(id, { ...request, ...result, id, owner: me.user });
  const { action, startup, target } = request;
  const { changes, notes, confirmation } = result;
  const expires_at = new Date(Date.now() + 15 * 60_000).toISOString();
  return { status: 200, body: { id, action, startup, target, changes, notes, confirmation, expires_at } };
}

export function startOperation(request: { plan_id: string; confirmation: string | null }, me: Account): Reply {
  const plan = plans.get(request.plan_id);
  if (plan?.owner !== me.user) return problem(404, "not_found");
  if (plan.operationId) return problem(409, "plan_used", { operation_id: plan.operationId });
  if (request.confirmation !== plan.confirmation) return problem(422, "confirmation_mismatch");
  if ([...operations.values()].some((operation) => view(operation).status === "running")) {
    return problem(409, "operation_in_progress");
  }
  const operation = { plan, id: randomUUID(), startedAt: Date.now(), applied: false, revealed: false };
  plan.operationId = operation.id;
  operations.set(operation.id, operation);
  return { status: 202, body: view(operation) };
}

export function getOperation(id: string, me: Account): Reply {
  const operation = operations.get(id);
  const startup = operation?.plan.startup;
  const canRead = me.role === "secops" || (startup && me.startups.includes(startup));
  return operation && canRead ? { status: 200, body: view(operation) } : problem(404, "not_found");
}

export function revealCredential(id: string, me: Account): Reply {
  const operation = operations.get(id);
  if (
    operation?.plan.owner !== me.user ||
    operation.plan.action !== "platform.connect" ||
    operation.revealed ||
    view(operation).status !== "succeeded" ||
    Date.now() - operation.startedAt > CREDENTIAL_MS
  ) {
    return problem(404, "not_found");
  }
  operation.revealed = true;
  const secret = `mock-${randomUUID()}`;
  const fields =
    operation.plan.params?.platform === "scaleway"
      ? [
          { name: "URL", value: "https://logs.example.org/scaleway", secret: false },
          { name: "Authorization", value: `Basic ${secret}`, secret: true },
        ]
      : [
          { name: "AGENT_PUSH_URL", value: "https://logs.example.org/coolify", secret: false },
          { name: "AGENT_PUSH_USER", value: "mock-user", secret: false },
          { name: "AGENT_PUSH_PWD", value: secret, secret: true },
        ];
  return { status: 200, body: { fields } };
}

function view(operation: StoredOperation) {
  const { plan, id, startedAt } = operation;
  const last = plan.steps.length - 1;
  const done = Math.floor((Date.now() - startedAt) / STEP_MS);
  const failsAt = plan.target.includes("fail") ? Math.min(2, last) : Number.POSITIVE_INFINITY;
  const failed = done > failsAt;
  const status = failed ? "failed" : done > last ? "succeeded" : "running";
  if (status === "succeeded" && !operation.applied) {
    operation.applied = true;
    plan.apply();
  }
  const steps = plan.steps.map((name, i) => {
    if (failed && i === failsAt) return { name, result: "failed", detail: "Le serveur ne répond pas." };
    if (failed && i > failsAt) return { name, result: "skipped", detail: "non exécutée" };
    if (i > done) return { name, result: "pending" };
    if (i === done) return { name, result: "running" };
    const skipped = plan.skipped?.[name];
    if (skipped) return { name, result: "skipped", detail: skipped };
    if (plan.action === "platform.disconnect" && name === "Prise en compte") {
      return {
        name,
        result: "skipped",
        detail: "révocation non vérifiée : la console a redémarré depuis le retrait",
      };
    }
    if (name === "Table de Vector" && plan.target === "bibliotheque") {
      return {
        name,
        result: "skipped",
        detail: "Le palier est enregistré mais pas encore appliqué. Nouvel essai automatique toutes les cinq minutes.",
      };
    }
    if (name === "Chargement par Prometheus" && plan.target === "CertificatExpire") {
      return { name, result: "skipped", detail: "La règle est écrite, Prometheus ne l'a pas encore chargée." };
    }
    if (name === "Chargement" && plan.target === "Lenteur API") {
      return {
        name,
        result: "skipped",
        detail: "Enregistré, pas encore chargé. Nouvel essai toutes les cinq minutes.",
      };
    }
    if (plan.action === "waf.deploy") return { name, result: "ok", detail: "déploiement mock-1 mis en file" };
    return name === "Message à secops"
      ? { name, result: "no_response", detail: "Le message n'est pas parti. Prévenez secops." }
      : { name, result: "ok" };
  });
  return {
    id,
    action: plan.action,
    startup: plan.startup,
    target: plan.target,
    actor: plan.owner,
    status,
    steps,
    started_at: new Date(startedAt).toISOString(),
    ...(failed && {
      error: {
        title: "Opération arrêtée",
        status: 502,
        code: "upstream_unavailable",
        detail: "Le serveur ne répond pas.",
      },
    }),
  };
}
