import { expect, test } from "vitest";
import { canSeeApps } from "@/lib/roles";

test("shows apps to secops and to teams that own a startup only", () => {
  const me = (role: "secops" | "team" | "member" | "none", startups: string[] = []) => ({ user: "a", role, startups });
  expect(canSeeApps(me("secops"))).toBe(true);
  expect(canSeeApps(me("team", ["potager"]))).toBe(true);
  expect(canSeeApps(me("team"))).toBe(false);
  expect(canSeeApps(me("member", ["potager"]))).toBe(false);
  expect(canSeeApps(me("none", ["potager"]))).toBe(false);
});
