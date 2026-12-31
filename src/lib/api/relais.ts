import { randomUUID } from "node:crypto";

const FORMAT_REQUETE = /^[A-Za-z0-9-]{1,64}$/;

/**
 * oauth2-proxy découpe une session trop longue en `<nom>_0`, `<nom>_1`…
 * La valeur est reprise telle quelle : la décoder invaliderait sa signature.
 */
export function cookieDeSession(entete: string | null, nom: string): string | null {
  const paires = (entete ?? "")
    .split(";")
    .map((paire) => paire.trim())
    .filter((paire) => {
      const cle = paire.slice(0, paire.indexOf("="));
      return cle === nom || (cle.startsWith(`${nom}_`) && /^\d+$/.test(cle.slice(nom.length + 1)));
    });
  return paires.length > 0 ? paires.join("; ") : null;
}

export function identifiantDeRequete(recu: string | null): string {
  return recu && FORMAT_REQUETE.test(recu) ? recu : randomUUID();
}
