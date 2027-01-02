export type Json = Record<string, unknown>;
export type Reply = { status: number; body: unknown };
export type Change = { label: string; before: string | null; after: string | null };
export type Draft = {
  changes: Change[];
  notes: string[];
  confirmation: string | null;
  steps: string[];
  /** Reason of each step to skip, by step name. */
  skipped?: Record<string, string>;
  apply: () => void;
};

export const problem = (status: number, code: string, extra: Json = {}): Reply => ({
  status,
  body: { title: code, status, code, ...extra },
});
export const invalid = (name: string, message: string) =>
  problem(422, "invalid_params", { fields: [{ name, message }] });

export const added = (label: string, after: string): Change => ({ label, before: null, after });
export const removed = (label: string, before: string): Change => ({ label, before, after: null });
