import type { z } from "zod";
import { Probleme } from "./schemas.ts";

export type Echec = { ok: false; code: string; requete: string };
export type Resultat<T> = { ok: true; data: T } | Echec;

export type Relais = { cookie: string | null; requete: string };

const DELAI_MS = 8_000;

export async function appeler<S extends z.ZodType>(
  base: string | undefined,
  chemin: string,
  schema: S,
  relais: Relais,
): Promise<Resultat<z.output<S>>> {
  const echec = (code: string, requete = relais.requete): Echec => ({ ok: false, code, requete });

  if (!relais.cookie) return echec("not_connected");
  if (!base) {
    journaliser(chemin, relais.requete, "adresse du service absente de la configuration");
    return echec("unreachable");
  }

  let reponse: Response;
  let corps: unknown;
  try {
    reponse = await fetch(new URL(chemin, base), {
      headers: {
        accept: "application/json",
        cookie: relais.cookie,
        "x-request-id": relais.requete,
      },
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(DELAI_MS),
    });
    corps = await reponse.json().catch(() => null);
  } catch (erreur) {
    journaliser(chemin, relais.requete, erreur instanceof Error ? erreur.name : "erreur réseau");
    return echec("unreachable");
  }

  if (!reponse.ok) {
    const probleme = Probleme.safeParse(corps);
    const code = probleme.success ? probleme.data.code : "unreachable";
    if (reponse.status >= 500) journaliser(chemin, relais.requete, `${reponse.status} ${code}`);
    return echec(code, probleme.data?.request_id ?? relais.requete);
  }

  const lu = schema.safeParse(corps);
  if (!lu.success) {
    const champs = lu.error.issues.map((i) => i.path.join(".")).join(", ");
    journaliser(chemin, relais.requete, `réponse hors contrat : ${champs}`);
    return echec("internal");
  }
  return { ok: true, data: lu.data };
}

function journaliser(chemin: string, requete: string, raison: string) {
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      level: "error",
      message: `Appel en échec : ${raison}`,
      request_id: requete,
      path: chemin.split("?")[0],
    }),
  );
}
