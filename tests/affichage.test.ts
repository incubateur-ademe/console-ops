import { expect, test } from "vitest";
import { filtrer } from "@/lib/filtre";
import { dateEnToutesLettres, etatWaf, messageEchec } from "@/lib/libelles";
import { voitDesApps } from "@/lib/roles";
import { segment } from "@/lib/segment";

test("filtre sans tenir compte des accents ni de l'ordre", () => {
  const items = ["Potager, préproduction", "Boussole, production"];
  expect(filtrer(items, "preprod POTAGER", (i) => [i])).toEqual([items[0]]);
  expect(filtrer(items, "  ", (i) => [i])).toEqual(items);
});

test("affiche les dates à l'heure de Paris", () => {
  expect(dateEnToutesLettres("2026-07-01T22:05:00Z")).toBe("2 juillet 2026 à 00 h 05");
});

test("un mode inconnu n'est jamais présenté comme un blocage", () => {
  expect(etatWaf({ live: true, mode: "block" }).ton).toBe("ok");
  for (const mode of ["", "enforce", "toString"]) {
    expect(etatWaf({ live: true, mode })).toEqual({ libelle: "Mode inconnu", ton: "erreur" });
  }
  expect(etatWaf({ live: false, mode: "block" }).ton).toBe("neutre");
});

test("tout code a un message", () => {
  expect(messageEchec("not_connected").titre).toBe("Session expirée");
  expect(messageEchec("nouveau").titre).toBe("Erreur inattendue");
});

test("seuls secops et les équipes avec une startup voient des apps", () => {
  const moi = (role: "secops" | "team" | "member" | "none", startups: string[] = []) => ({ user: "a", role, startups });
  expect(voitDesApps(moi("secops"))).toBe(true);
  expect(voitDesApps(moi("team", ["s"]))).toBe(true);
  expect(voitDesApps(moi("team"))).toBe(false);
  expect(voitDesApps(moi("member", ["s"]))).toBe(false);
  expect(voitDesApps(moi("none"))).toBe(false);
});

test("un segment mal encodé ne lève pas d'erreur", () => {
  expect(segment("a%20b")).toBe("a b");
  expect(segment("%E0%A4%A")).toBe("%E0%A4%A");
});
