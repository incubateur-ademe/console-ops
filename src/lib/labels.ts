import type {
  Alert,
  AlertTemplate,
  App,
  Ceiling,
  InfraAlert,
  LogLineCheck,
  Me,
  Platform,
  RecipientType,
} from "./api/schemas.ts";

export type Tone = "ok" | "warning" | "error" | "neutral";
export type Status = { label: string; tone: Tone };

export const PLATFORM: Record<App["platform"], string> = {
  scalingo: "Scalingo",
  coolify: "Coolify",
  scaleway: "Scaleway",
};

const WAF_PLATFORM = new Map([
  ...Object.entries(PLATFORM),
  ["koyeb", "Koyeb"],
  ["scaleway-serverless", "Scaleway Serverless"],
  ["vm", "Machine virtuelle"],
]);

export const wafPlatformLabel = (platform: string): string => WAF_PLATFORM.get(platform) ?? platform;

/** waf-ops appends the variable a version comes from: "1.4.0 ({{server.WAF_BASE}})". */
export const wafBaseLabel = (base: string): string => base.replace(/ \(\{\{[^{}]+\}\}\)$/, "");

const REGION = new Map([
  ["osc-fr1", "France (osc-fr1)"],
  ["osc-secnum-fr1", "France SecNumCloud (osc-secnum-fr1)"],
  ["fr-par", "Paris (fr-par)"],
  ["nl-ams", "Amsterdam (nl-ams)"],
  ["pl-waw", "Varsovie (pl-waw)"],
  ["it-mil", "Milan (it-mil)"],
]);

export const regionLabel = (region: string): string => REGION.get(region) ?? region;

export const SOURCE: Record<App["source"]["status"], Status> = {
  connected: { label: "Branchée", tone: "ok" },
  silent: { label: "En attente", tone: "warning" },
  disconnected: { label: "Non branchée", tone: "neutral" },
};

export const PLATFORM_STATUS: Record<Platform["status"], Status> = {
  waiting: { label: "Aucun log reçu", tone: "neutral" },
  connected: { label: "Logs reçus", tone: "ok" },
  silent: { label: "Logs interrompus", tone: "warning" },
};

export const CONFORMITY: Record<App["conformity"]["status"], Status> = {
  conform: { label: "Conformes", tone: "ok" },
  not_conform: { label: "À corriger", tone: "warning" },
  no_logs: { label: "Non configurés", tone: "neutral" },
};

export const LOG_LINE: Record<LogLineCheck["status"], Status> = {
  conform: { label: "Conforme", tone: "ok" },
  not_conform: { label: "À corriger", tone: "warning" },
};

export const ROLE: Record<Me["role"], string> = {
  secops: "Secops",
  team: "Équipe",
  member: "Membre",
  none: "Sans accès",
};

const WAF_MODE = new Map<string, Status>([
  ["block", { label: "Blocage", tone: "ok" }],
  ["detection", { label: "Détection seule", tone: "warning" }],
  ["force", { label: "Détection forcée", tone: "warning" }],
]);

export function wafStatus(waf: { live: boolean; mode: string }): Status {
  if (!waf.live) return { label: "Pas en service", tone: "neutral" };
  return WAF_MODE.get(waf.mode) ?? { label: "Mode inconnu", tone: "error" };
}

const CHECKLIST = new Map<string, Status>([
  ["ok", { label: "Fait", tone: "ok" }],
  ["failed", { label: "À corriger", tone: "error" }],
  ["waiting", { label: "En attente", tone: "warning" }],
]);
export const checklistStatus = (status: string): Status =>
  CHECKLIST.get(status) ?? { label: "État inconnu", tone: "neutral" };

const LOCK = new Map<string, Status>([
  ["set", { label: "Posée", tone: "ok" }],
  ["unset", { label: "Non posée", tone: "error" }],
]);
export const lockStatus = (lock: string): Status => LOCK.get(lock) ?? { label: "État inconnu", tone: "neutral" };

const FLEET_TASK = new Map([
  ["audit", "Audit"],
  ["certificats", "Certificats"],
  ["github", "GitHub"],
  ["cloudflare", "Cloudflare"],
]);
export const fleetTaskLabel = (name: string): string => FLEET_TASK.get(name) ?? name;

const ACTION = new Map([
  ["source.connect", "Branchement des logs"],
  ["source.disconnect", "Débranchement des logs"],
  ["platform.connect", "Branchement d'une plateforme"],
  ["platform.disconnect", "Débranchement d'une plateforme"],
  ["alert.create", "Création d'une alerte"],
  ["alert.update", "Modification d'une alerte"],
  ["alert.enable", "Activation d'une alerte"],
  ["alert.disable", "Coupure d'une alerte"],
  ["alert.test", "Test d'une alerte"],
  ["alert.delete", "Suppression d'une alerte"],
  ["recipient.create", "Ajout d'un destinataire"],
  ["recipient.delete", "Suppression d'un destinataire"],
  ["push.subscribe", "Activation des notifications"],
  ["push.unsubscribe", "Arrêt des notifications"],
  ["ceiling.set", "Changement de plafond"],
  ["ceiling.set_max", "Changement du plafond maximal"],
  ["infra_alert.update", "Modification d'une alerte d'infrastructure"],
  ["infra_alert.mute", "Coupure d'une alerte d'infrastructure"],
  ["infra_alert.unmute", "Reprise d'une alerte d'infrastructure"],
  ["alias.set", "Ajout d'un alias"],
  ["alias.delete", "Suppression d'un alias"],
  ["config.rollback", "Retour arrière"],
  ["waf.provision", "Création d'un WAF"],
  ["waf.deploy", "Déploiement d'un WAF"],
  ["waf.set_upstream", "Enregistrement de l'origine d'un WAF"],
  ["waf.lock", "Enregistrement du verrouillage d'un WAF"],
  ["waf.check", "Contrôle d'un WAF"],
  ["provision", "Création d'un WAF"],
  ["provisionner", "Création d'un WAF"],
  ["deployer", "Déploiement d'un WAF"],
]);

export const actionLabel = (action: string): string => ACTION.get(action) ?? action;

const INFRA_ALERT = new Map<string, Status>([
  ["ok", { label: "Normale", tone: "ok" }],
  ["pending", { label: "En attente", tone: "warning" }],
  ["firing", { label: "Déclenchée", tone: "error" }],
  ["unknown", { label: "Pas encore évaluée", tone: "neutral" }],
]);

/** The one alert that cannot be edited fires all the time: its silence reveals an outage. */
export function infraAlertStatus({ state, editable }: Pick<InfraAlert, "state" | "editable">): Status {
  const status = INFRA_ALERT.get(state);
  if (!status) return { label: "État inconnu", tone: "error" };
  if (editable || state === "unknown") return status;
  return state === "firing" ? { label: "Active", tone: "ok" } : { label: "Arrêtée", tone: "error" };
}

const SEVERITY = new Map([
  ["critical", "Critique"],
  ["warning", "Avertissement"],
  ["none", "Aucune"],
]);

export const SEVERITIES = ["critical", "warning"];
export const severityLabel = (severity: string): string => SEVERITY.get(severity) ?? (severity || "Inconnue");

const TEMPLATE_LABEL = new Map([
  ["app", "app"],
  ["component_id", "composant"],
  ["component_kind", "type de composant"],
  ["error_type", "type d'erreur"],
  ["instance", "instance"],
  ["integration", "canal"],
  ["job", "service"],
  ["reason", "motif"],
  ["upstream", "adresse"],
  ["username", "compte"],
  ["vm", "VM"],
]);

/** Prometheus fills these templates only when it sends the alert, so a rule carries them unresolved. */
export const readableTemplate = (message: string): string =>
  message
    .replace(/\{\{\s*\$labels\.(\w+)[^{}]*\}\}/g, (_, label: string) => `[${TEMPLATE_LABEL.get(label) ?? label}]`)
    .replace(/\{\{\s*\$value\b[^{}]*\}\}/g, "[valeur]");

const DURATION_UNIT = new Map([
  ["s", "seconde"],
  ["m", "minute"],
  ["h", "heure"],
  ["d", "jour"],
]);

export function durationLabel(duration: string): string {
  const [, count, unit] = /^(\d+)([smhd])$/.exec(duration) ?? [];
  if (!count || !unit) return duration;
  if (Number(count) === 0) return "Immédiate";
  return `${count} ${DURATION_UNIT.get(unit)}${Number(count) > 1 ? "s" : ""}`;
}

const number = new Intl.NumberFormat("fr-FR", { maximumSignificantDigits: 15 });
export const formatNumber = (value: number): string => number.format(value);

const share = new Intl.NumberFormat("fr-FR", { style: "percent", maximumSignificantDigits: 2 });
export const shareLabel = (count: number, total: number): string => (total > 0 ? share.format(count / total) : "?");

export const rateLimitLabel = ({ events, window }: { events: number; window: string }): string =>
  `${plural(events, "requête")} en ${durationLabel(window)}`;

export const rateLabel = (lines: number): string => `${formatNumber(lines)} lignes par minute`;

export function ceilingStatus({ current_rate, tier }: Ceiling): Status {
  if (current_rate === null) return { label: "Débit inconnu", tone: "neutral" };
  if (current_rate >= tier) return { label: "Plafond atteint", tone: "error" };
  const percent = `${Math.floor((current_rate / tier) * 100)} % du palier`;
  return { label: percent, tone: current_rate >= tier * 0.8 ? "warning" : "ok" };
}

export const ALERT_TEMPLATE: Record<AlertTemplate, string> = {
  http_5xx_rate: "Taux d'erreurs 5xx",
  latency: "Temps de réponse",
  app_errors: "Erreurs de l'app",
  log_text: "Texte dans les logs",
  no_logs: "Absence de logs",
};

export const RECIPIENT_TYPE: Record<RecipientType, string> = {
  teams: "Canal Teams",
  mail: "Adresse mail",
  webhook: "Webhook",
};
export const recipientTypeLabel = (type: string): string =>
  new Map<string, string>(Object.entries(RECIPIENT_TYPE)).get(type) ?? "Type inconnu";

export const plural = (count: number, noun: string): string => `${formatNumber(count)} ${noun}${count > 1 ? "s" : ""}`;

const minutesLabel = (minutes: number): string =>
  minutes >= 60 && minutes % 60 === 0 ? plural(minutes / 60, "heure") : plural(minutes, "minute");

export function conditionLabel({ template, threshold, text, for_minutes }: Alert["settings"]): string {
  const period = minutesLabel(for_minutes);
  if (template === "no_logs") return `Aucun log pendant ${period}`;
  if (threshold === null) return "Condition inconnue";
  switch (template) {
    case "http_5xx_rate":
      return `Plus de ${formatNumber(threshold)} % d'erreurs 5xx sur ${period}`;
    case "latency":
      return `95e centile au-dessus de ${formatNumber(threshold)} ms sur ${period}`;
    case "app_errors":
      return `Au moins ${plural(threshold, "erreur")} de l'app sur ${period}`;
    case "log_text":
      return `Au moins ${plural(threshold, "ligne")} contenant «\u00a0${text}\u00a0» sur ${period}`;
    default:
      return "Condition inconnue";
  }
}

export function measureLabel({ value, settings }: Pick<Alert, "value" | "settings">): string | undefined {
  if (value === undefined) return;
  const rounded = Math.round(value * 10) / 10;
  switch (settings.template) {
    case "http_5xx_rate":
      return `${formatNumber(rounded)} %`;
    case "latency":
      return `${formatNumber(rounded)} ms`;
    case "app_errors":
      return plural(rounded, "erreur");
    case "log_text":
      return plural(rounded, "ligne");
  }
}

export function alertStatus({ enabled, state }: Pick<Alert, "enabled" | "state">): Status {
  if (!enabled) return { label: "Coupée", tone: "neutral" };
  if (state === "ok") return { label: "Normale", tone: "ok" };
  if (state === "firing") return { label: "Déclenchée", tone: "error" };
  return { label: "État inconnu", tone: state === "unknown" ? "neutral" : "error" };
}

const MATCH = new Map<string, Status>([
  ["same_name", { label: "Nom identique", tone: "ok" }],
  ["alias", { label: "Alias", tone: "ok" }],
  ["unassigned", { label: "Sans startup", tone: "neutral" }],
  ["new", { label: "Nouveau", tone: "warning" }],
]);

export function matchStatus({ match, startups }: { match: string; startups: string[] }): Status {
  if (match === "alias" && startups.length > 1) return { label: "Projet partagé", tone: "ok" };
  return MATCH.get(match) ?? { label: "Correspondance inconnue", tone: "error" };
}

const NAME_SOURCE = new Map([
  ["scalingo", "Scalingo"],
  ["scaleway", "Scaleway"],
  ["coolify", "Coolify"],
  ["waf", "WAF"],
  ["logs", "Logs"],
]);

export const nameSourceLabel = (source: string): string => NAME_SOURCE.get(source) ?? source;

const RESULT = new Map<string, Status>([
  ["success", { label: "Réussie", tone: "ok" }],
  ["failure", { label: "Échouée", tone: "error" }],
  ["denied", { label: "Refusée", tone: "warning" }],
  ["interrupted", { label: "Interrompue", tone: "warning" }],
]);

export const resultStatus = (result: string): Status =>
  RESULT.get(result) ?? { label: "Résultat inconnu", tone: "error" };

export function failureMessage(code: string): { title: string; hint: string } {
  switch (code) {
    case "not_connected":
      return { title: "Session expirée", hint: "Rechargez la page pour vous reconnecter." };
    case "forbidden":
      return { title: "Accès refusé", hint: "Demandez l'accès à secops." };
    case "not_found":
      return { title: "Page introuvable", hint: "Vérifiez l'adresse." };
    case "invalid_params":
      return { title: "Adresse incorrecte", hint: "Revenez à la première page." };
    case "identity_unavailable":
      return { title: "Vérification de session impossible", hint: "Réessayez dans une minute." };
    case "not_in_service":
      return { title: "Service indisponible", hint: "Cette action n'est pas encore en service." };
    case "unreachable":
    case "upstream_unavailable":
      return { title: "Service indisponible", hint: "Réessayez dans une minute." };
    default:
      return { title: "Erreur inattendue", hint: "Transmettez l'identifiant à secops." };
  }
}

export function writeFailureMessage(code: string): { title: string; hint: string } {
  switch (code) {
    case "invalid_params":
      return { title: "Valeurs refusées", hint: "Corrigez les champs, puis recommencez." };
    case "not_found":
      return { title: "Élément introuvable", hint: "Vérifiez le nom." };
    case "no_change":
      return { title: "Aucun changement à faire", hint: "Fermez cette fenêtre." };
    case "object_changed":
      return { title: "Réglage modifié entre-temps", hint: "Annulez d'abord sa modification la plus récente." };
    case "plan_changed":
      return { title: "Situation modifiée depuis la vérification", hint: "Relancez la vérification." };
    case "plan_expired":
      return { title: "Vérification expirée", hint: "Relancez la vérification." };
    case "plan_used":
      return { title: "Opération déjà lancée", hint: "Consultez l'historique." };
    case "operation_in_progress":
      return { title: "Autre opération en cours", hint: "Réessayez dans quelques minutes." };
    case "confirmation_mismatch":
      return { title: "Confirmation incorrecte", hint: "Recopiez exactement le nom demandé." };
    default:
      return failureMessage(code);
  }
}

const OPERATION = new Map<string, Status>([
  ["running", { label: "En cours", tone: "neutral" }],
  ["succeeded", { label: "Réussie", tone: "ok" }],
  ["failed", { label: "Échouée", tone: "error" }],
  ["interrupted", { label: "Interrompue", tone: "warning" }],
]);

export const operationStatus = (status: string): Status =>
  OPERATION.get(status) ?? { label: "État inconnu", tone: "error" };

const STEP = new Map<string, Status>([
  ["pending", { label: "En attente", tone: "neutral" }],
  ["running", { label: "En cours", tone: "neutral" }],
  ["ok", { label: "Terminée", tone: "ok" }],
  ["skipped", { label: "Non exécutée", tone: "neutral" }],
  ["failed", { label: "Échouée", tone: "error" }],
  ["no_response", { label: "Sans réponse", tone: "warning" }],
]);

export const stepStatus = (result: string): Status => STEP.get(result) ?? { label: "État inconnu", tone: "error" };

const day = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${day.format(date)} à ${time.format(date).replace(":", "\u00a0h\u00a0")}`;
}
