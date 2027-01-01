import { added, type Change, type Draft, invalid, problem, type Reply, removed } from "./mock-replies.ts";

const MAX_ITEMS = 20;
const TEAMS_HOSTS = [".logic.azure.com", ".api.powerplatform.com", ".webhook.office.com"];
const TYPES = ["teams", "mail", "webhook"];
const TEMPLATES: Record<string, string> = {
  http_5xx_rate: "Taux d'erreurs 5xx",
  latency: "Temps de réponse",
  app_errors: "Erreurs de l'app",
  log_text: "Texte dans les logs",
  no_logs: "Absence de logs",
};
const OUT_OF_SERVICE = { detail: "Les alertes d'équipe ne sont pas encore en service." };

type AlertSettings = {
  app: string;
  template: string;
  threshold: number | null;
  text?: string;
  for_minutes: number;
  recipients: string[];
};
export type MockAlert = {
  id: string;
  name: string;
  startup: string;
  enabled: boolean;
  state: string;
  since?: string;
  value?: number;
  settings: AlertSettings;
};
export type MockRecipient = { name: string; startup: string; type: string; address_set: boolean };
export type AlertParams = Partial<AlertSettings> & { type?: string; address?: string };
type AlertRequest = { action: string; startup: string | null; target: string; params?: AlertParams };
type AlertState = {
  apps: { name: string; startup: string | null }[];
  alerts: MockAlert[];
  recipients: MockRecipient[];
};

const LABELS: [string, (settings: AlertSettings) => string | null][] = [
  ["App", (s) => s.app],
  ["Modèle", (s) => TEMPLATES[s.template] ?? s.template],
  ["Seuil", (s) => (s.threshold === null ? null : String(s.threshold))],
  ["Texte", (s) => s.text ?? null],
  ["Fenêtre", (s) => `${s.for_minutes} min`],
  ["Destinataires", (s) => s.recipients.toSorted().join(", ") || null],
];

function thresholdError({ template, threshold }: AlertParams): string | null {
  const value = typeof threshold === "number" ? threshold : Number.NaN;
  switch (template) {
    case "http_5xx_rate":
      return value >= 0 && value < 100 ? null : "Un pourcentage de 0 à moins de 100 est attendu.";
    case "latency":
      return value > 0 ? null : "Une durée supérieure à 0 est attendue.";
    case "no_logs":
      return threshold === null ? null : "Aucun seuil n'est attendu.";
    default:
      return Number.isInteger(value) && value >= 1 ? null : "Un nombre entier d'au moins 1 est attendu.";
  }
}

function settingsOf(params: AlertParams, startup: string, state: AlertState): AlertSettings | Reply {
  const { app = "", template = "", threshold = null, text, for_minutes = 0, recipients = [] } = params;
  if (!state.apps.some((a) => a.name === app && a.startup === startup)) {
    return invalid("params.app", "Cette app n'appartient pas à la startup.");
  }
  if (!(template in TEMPLATES)) return invalid("params.template", "Ce modèle n'existe pas.");
  const error = thresholdError(params);
  if (error) return invalid("params.threshold", error);
  if (template === "log_text" ? !text || text.length > 256 : text !== undefined) {
    return invalid("params.text", "Un texte de 1 à 256 caractères est attendu pour ce modèle seulement.");
  }
  if (!Number.isInteger(for_minutes) || for_minutes < 1 || for_minutes > 1_440) {
    return invalid("params.for_minutes", "Un nombre de minutes de 1 à 1440 est attendu.");
  }
  const unknown = recipients.find((name) => !state.recipients.some((r) => r.name === name && r.startup === startup));
  if (unknown) return invalid("params.recipients", `Le destinataire ${unknown} n'existe pas.`);
  return { app, template, threshold, ...(text && { text }), for_minutes, recipients };
}

const settingChanges = (before: AlertSettings | null, after: AlertSettings | null): Change[] =>
  LABELS.map(([label, read]) => ({
    label,
    before: before && read(before),
    after: after && read(after),
  })).filter((change) => change.before !== change.after);

const plan = (changes: Change[], steps: string[], apply: () => void, extra: Partial<Draft> = {}): Draft => ({
  changes,
  notes: [],
  confirmation: null,
  steps,
  apply,
  ...extra,
});

export function draftAlert({ action, startup, target, params }: AlertRequest, state: AlertState): Draft | Reply {
  if (!startup) return invalid("startup", "La startup est obligatoire.");
  if (!target.trim() || target.length > 64) return invalid("target", "Un nom de 1 à 64 caractères est attendu.");
  if (process.env.OUTAGE === "alerts") return problem(503, "upstream_unavailable", OUT_OF_SERVICE);
  const alert = state.alerts.find((a) => a.name === target && a.startup === startup);
  const steps = ["Commit", "Chargement"];

  if (action === "alert.create") {
    if (alert) return invalid("target", "Une alerte porte déjà ce nom.");
    if (state.alerts.filter((a) => a.startup === startup).length >= MAX_ITEMS) {
      return invalid("target", `La startup a déjà ${MAX_ITEMS} alertes.`);
    }
    const settings = settingsOf(params ?? {}, startup, state);
    if ("status" in settings) return settings;
    const readsRouter = settings.template === "latency" || settings.template === "http_5xx_rate";
    const created = { id: `${startup}-${target}`, name: target, startup, enabled: true, state: "unknown", settings };
    return plan(settingChanges(null, settings), steps, () => state.alerts.push(created), {
      notes: readsRouter ? ["Aucun log du routeur reçu depuis 24 heures pour cette app."] : [],
    });
  }
  if (!alert) return problem(404, "not_found");

  switch (action) {
    case "alert.update": {
      const settings = settingsOf(params ?? {}, startup, state);
      if ("status" in settings) return settings;
      const changes = settingChanges(alert.settings, settings);
      if (changes.length === 0) return problem(409, "no_change", { detail: "Ces réglages sont déjà en place." });
      return plan(changes, steps, () => {
        alert.settings = settings;
      });
    }
    case "alert.disable":
    case "alert.enable": {
      const enabled = action === "alert.enable";
      const label = (isEnabled: boolean) => (isEnabled ? "active" : "coupée");
      if (alert.enabled === enabled) {
        return problem(409, "no_change", { detail: `L'alerte est déjà ${label(enabled)}.` });
      }
      return plan(
        [{ label: "État", before: label(alert.enabled), after: label(enabled) }],
        enabled ? steps : [...steps, "Message à secops"],
        () => Object.assign(alert, { enabled, state: "unknown", since: undefined, value: undefined }),
      );
    }
    case "alert.test": {
      const usable = state.recipients
        .filter((r) => r.startup === startup && r.address_set && alert.settings.recipients.includes(r.name))
        .map((r) => r.name);
      if (usable.length === 0) return invalid("target", "Aucun destinataire de cette alerte n'a d'adresse.");
      return plan(
        usable.map((name) => added("Essai", name)),
        usable.map((name) => `Envoi à ${name}`),
        () => {},
      );
    }
    case "alert.delete":
      return plan(
        settingChanges(alert.settings, null),
        steps,
        () => state.alerts.splice(state.alerts.indexOf(alert), 1),
        { confirmation: target },
      );
    default:
      return invalid("action", "Cette action n'existe pas.");
  }
}

function addressError(type: string, address: string): string | null {
  if (type === "mail") return address.split("@").length === 2 ? null : "Cette adresse mail est invalide.";
  const url = URL.canParse(address) ? new URL(address) : null;
  if (/[{}]/.test(address)) return "accolades refusées dans l'URL";
  if (url?.protocol !== "https:" || url.port || url.username || url.password) {
    return "Une adresse https sans identifiant ni port est attendue.";
  }
  return type !== "teams" || TEAMS_HOSTS.some((host) => url.hostname.endsWith(host))
    ? null
    : "Cette adresse n'est pas celle d'un canal Teams.";
}

export function draftRecipient({ action, startup, target, params }: AlertRequest, state: AlertState): Draft | Reply {
  if (!startup) return invalid("startup", "La startup est obligatoire.");
  if (!target.trim() || target.length > 64) return invalid("target", "Un nom de 1 à 64 caractères est attendu.");
  if (process.env.OUTAGE === "alerts") return problem(503, "upstream_unavailable", OUT_OF_SERVICE);
  const recipient = state.recipients.find((r) => r.name === target && r.startup === startup);

  if (action === "recipient.create") {
    const { type = "", address = "" } = params ?? {};
    if (!TYPES.includes(type)) return invalid("params.type", "Ce type n'existe pas.");
    if (recipient && recipient.type !== type) {
      return invalid("params.type", "Ce destinataire existe déjà avec un autre type.");
    }
    const error = addressError(type, address);
    if (error) return invalid("params.address", error);
    if (!recipient && state.recipients.filter((r) => r.startup === startup).length >= MAX_ITEMS) {
      return invalid("target", `La startup a déjà ${MAX_ITEMS} destinataires.`);
    }
    return plan(
      recipient ? [{ label: "Adresse", before: "masquée", after: "remplacée" }] : [added("Type", type)],
      ["Enregistrement de l'adresse", ...(recipient ? [] : ["Commit"]), "Chargement"],
      () => {
        if (recipient) recipient.address_set = true;
        else state.recipients.push({ name: target, startup, type, address_set: true });
      },
    );
  }
  if (!recipient) return problem(404, "not_found");
  if (action !== "recipient.delete") return invalid("action", "Cette action n'existe pas.");
  const users = state.alerts.filter((a) => a.startup === startup && a.settings.recipients.includes(target));
  return plan(
    [removed("Type", recipient.type), ...users.map((a) => removed("Alerte", a.name))],
    ["Commit", "Chargement"],
    () => {
      state.recipients.splice(state.recipients.indexOf(recipient), 1);
      for (const { settings } of users) settings.recipients = settings.recipients.filter((name) => name !== target);
    },
    { confirmation: target },
  );
}

export const recipientView = (recipient: MockRecipient, alerts: MockAlert[]) => ({
  ...recipient,
  used_by: alerts
    .filter((a) => a.startup === recipient.startup && a.settings.recipients.includes(recipient.name))
    .map((a) => a.name),
});

export const mockAlerts = (): MockAlert[] => [
  {
    id: "a1",
    name: "Erreurs 5xx API",
    startup: "potager",
    enabled: true,
    state: "firing",
    since: new Date(Date.now() - 18 * 60_000).toISOString(),
    value: 7.2,
    settings: {
      app: "potager-api",
      template: "http_5xx_rate",
      threshold: 5,
      for_minutes: 10,
      recipients: ["Canal Teams", "Astreinte"],
    },
  },
  {
    id: "a2",
    name: "Lenteur API",
    startup: "potager",
    enabled: true,
    state: "ok",
    settings: {
      app: "potager-api",
      template: "latency",
      threshold: 800,
      for_minutes: 10,
      recipients: ["Canal Teams"],
    },
  },
  {
    id: "a3",
    name: "Worker muet",
    startup: "potager",
    enabled: false,
    state: "unknown",
    settings: { app: "potager-worker", template: "no_logs", threshold: null, for_minutes: 60, recipients: [] },
  },
  {
    id: "a4",
    name: "Délai dépassé",
    startup: "boussole",
    enabled: true,
    state: "unknown",
    settings: {
      app: "boussole",
      template: "log_text",
      threshold: 5,
      text: "timeout",
      for_minutes: 1_440,
      recipients: ["Astreinte"],
    },
  },
];

export const mockRecipients = (): MockRecipient[] => [
  { name: "Canal Teams", startup: "potager", type: "teams", address_set: true },
  { name: "Astreinte", startup: "potager", type: "mail", address_set: false },
  { name: "Astreinte", startup: "boussole", type: "webhook", address_set: true },
];
