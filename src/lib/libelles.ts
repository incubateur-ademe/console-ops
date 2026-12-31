import type { App, Moi } from "./api/schemas.ts";

export type Ton = "ok" | "attention" | "erreur" | "neutre";
export type Etat = { libelle: string; ton: Ton };

export const PLATEFORME: Record<App["platform"], string> = {
  scalingo: "Scalingo",
  coolify: "Coolify",
  scaleway: "Scaleway",
};

export const SOURCE: Record<App["source"]["status"], Etat> = {
  connected: { libelle: "Branchée", ton: "ok" },
  silent: { libelle: "En attente", ton: "attention" },
  disconnected: { libelle: "Non branchée", ton: "neutre" },
};

export const CONFORMITE: Record<App["conformity"]["status"], Etat> = {
  conform: { libelle: "Conformes", ton: "ok" },
  not_conform: { libelle: "À corriger", ton: "attention" },
  no_logs: { libelle: "Non configurés", ton: "neutre" },
};

export const ROLE: Record<Moi["role"], string> = {
  secops: "Secops",
  team: "Équipe",
  member: "Membre",
  none: "Sans accès",
};

const MODE = new Map<string, Etat>([
  ["block", { libelle: "Blocage", ton: "ok" }],
  ["detection", { libelle: "Détection seule", ton: "attention" }],
  ["force", { libelle: "Détection forcée", ton: "attention" }],
]);

export function etatWaf(waf: { live: boolean; mode: string }): Etat {
  if (!waf.live) return { libelle: "Pas en service", ton: "neutre" };
  return MODE.get(waf.mode) ?? { libelle: "Mode inconnu", ton: "erreur" };
}

export function messageEchec(code: string): { titre: string; suite: string } {
  switch (code) {
    case "not_connected":
      return { titre: "Session expirée", suite: "Rechargez la page pour vous reconnecter." };
    case "forbidden":
      return { titre: "Accès refusé", suite: "Demandez l'accès à secops." };
    case "not_found":
      return { titre: "Page introuvable", suite: "Vérifiez l'adresse." };
    case "invalid_params":
      return { titre: "Adresse incorrecte", suite: "Revenez à la première page." };
    case "identity_unavailable":
      return { titre: "Vérification de session impossible", suite: "Réessayez dans une minute." };
    case "unreachable":
    case "upstream_unavailable":
      return { titre: "Service indisponible", suite: "Réessayez dans une minute." };
    default:
      return { titre: "Erreur inattendue", suite: "Transmettez l'identifiant à secops." };
  }
}

const jour = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
const heure = new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" });

export function dateEnToutesLettres(iso: string): string {
  const d = new Date(iso);
  return `${jour.format(d)} à ${heure.format(d).replace(":", " h ")}`;
}
