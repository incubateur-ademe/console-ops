import { randomBytes } from "node:crypto";
import type { MockRecipient } from "./mock-alerts.ts";
import { type Draft, problem, type Reply } from "./mock-replies.ts";
import type { MockCeiling } from "./mock-writes.ts";

export type MockHistoryEntry = {
  timestamp: string;
  source: string;
  actor: string;
  action: string;
  startup: string | null;
  target: string;
  result: string;
  details?: string;
  error_code?: string;
  commit?: string;
  revertible: boolean;
};
type State = {
  history: MockHistoryEntry[];
  ceilings: MockCeiling[];
  names: { name: string; startups: string[]; match: string }[];
  recipients: MockRecipient[];
};
type Revision = {
  label: string;
  before: string | null;
  after: string | null;
  read: (state: State) => string | null;
  write: (state: State, value: string | null) => void;
  note?: string;
  error?: string;
};

const potagerCeiling = (before: number, after: number): Revision => {
  const find = (state: State) => state.ceilings.find((c) => c.startup === "potager");
  return {
    label: "potager, plafond en lignes par minute",
    before: String(before),
    after: String(after),
    read: (state) => String(find(state)?.tier),
    write: (state, value) => Object.assign(find(state) ?? {}, { tier: Number(value) }),
  };
};

const jardins = (state: State) => state.names.find((n) => n.name === "jardins");

const revisions = new Map<string, Revision>([
  ["a".repeat(40), potagerCeiling(15_000, 5_000)],
  ["b".repeat(40), potagerCeiling(5_000, 15_000)],
  ["9".repeat(40), potagerCeiling(1_000, 30_000)],
  [
    "c".repeat(40),
    {
      label: "jardins, startups",
      before: null,
      after: "boussole, potager",
      read: (state) => jardins(state)?.startups.join(", ") || null,
      write: (state, value) => {
        const startups = value?.split(", ") ?? [];
        Object.assign(jardins(state) ?? {}, { startups, match: value ? "alias" : "unassigned" });
      },
    },
  ],
  [
    "d".repeat(40),
    {
      label: "potager, destinataire Produit",
      before: "E-mail",
      after: null,
      read: (state) => (state.recipients.some((r) => r.name === "Produit") ? "E-mail" : null),
      write: (state, value) => {
        state.recipients = state.recipients.filter((r) => r.name !== "Produit");
        if (value) state.recipients.push({ name: "Produit", startup: "potager", type: "mail", address_set: false });
      },
      note: "L'adresse du destinataire n'est pas rétablie. Ressaisissez-la après le retour arrière.",
    },
  ],
  [
    "e".repeat(40),
    {
      label: "potager, alerte Latence recherche",
      before: "Active",
      after: null,
      read: () => null,
      write: () => {},
      error: "Le destinataire « Support » de l'alerte « Latence recherche » n'existe plus.",
    },
  ],
]);

export function draftRollback(commit: string, actor: string, state: State): Draft | Reply {
  const entry = state.history.find((e) => e.commit === commit && e.revertible);
  const revision = revisions.get(commit);
  if (!entry || !revision) return problem(404, "not_found", { detail: "Ce changement ne peut pas être annulé." });
  const { label, before, after, read, write, note, error } = revision;
  if (error) return problem(422, "invalid_params", { detail: error });
  if (read(state) === before) return problem(409, "no_change");
  if (read(state) !== after) {
    return problem(409, "object_changed", { detail: `Ce réglage a été modifié depuis : ${label}.` });
  }
  return {
    changes: [{ label, before: after, after: before }],
    notes: note && before !== null ? [note] : [],
    confirmation: null,
    steps: ["Contrôle des valeurs", "Commit", "Chargement"],
    apply: () => {
      write(state, before);
      const newCommit = randomBytes(20).toString("hex");
      revisions.set(newCommit, { ...revision, before: after, after: before });
      state.history.unshift({
        ...entry,
        timestamp: new Date().toISOString(),
        actor,
        action: "config.rollback",
        commit: newCommit,
      });
    },
  };
}
