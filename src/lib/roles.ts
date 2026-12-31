import type { Me } from "./api/schemas.ts";

export function canSeeApps(me: Me): boolean {
  return me.role === "secops" || (me.role === "team" && me.startups.length > 0);
}

export function canSeeAttribution(me: Me): boolean {
  return me.role === "secops";
}
