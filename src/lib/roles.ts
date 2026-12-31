import type { Moi } from "./api/schemas.ts";

export function voitDesApps(moi: Moi): boolean {
  return moi.role === "secops" || (moi.role === "team" && moi.startups.length > 0);
}
