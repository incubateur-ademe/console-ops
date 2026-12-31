import type { App, Me } from "./api/schemas.ts";

export type Tone = "ok" | "warning" | "error" | "neutral";
export type Status = { label: string; tone: Tone };

export const PLATFORM: Record<App["platform"], string> = {
  scalingo: "Scalingo",
  coolify: "Coolify",
  scaleway: "Scaleway",
};

export const SOURCE: Record<App["source"]["status"], Status> = {
  connected: { label: "Branchée", tone: "ok" },
  silent: { label: "En attente", tone: "warning" },
  disconnected: { label: "Non branchée", tone: "neutral" },
};

export const CONFORMITY: Record<App["conformity"]["status"], Status> = {
  conform: { label: "Conformes", tone: "ok" },
  not_conform: { label: "À corriger", tone: "warning" },
  no_logs: { label: "Non configurés", tone: "neutral" },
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
    case "unreachable":
    case "upstream_unavailable":
      return { title: "Service indisponible", hint: "Réessayez dans une minute." };
    default:
      return { title: "Erreur inattendue", hint: "Transmettez l'identifiant à secops." };
  }
}

const day = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const time = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export function formatDate(iso: string): string {
  const date = new Date(iso);
  return `${day.format(date)} à ${time.format(date).replace(":", "\u00a0h\u00a0")}`;
}
