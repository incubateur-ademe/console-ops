import { expect, test } from "vitest";
import { cookieDeSession, identifiantDeRequete } from "@/lib/api/relais";

const NOM = "_oauth2_proxy_gh";

test("ne relaie que le cookie de session, sans le décoder", () => {
  expect(cookieDeSession(`autre=1; ${NOM}=a%2Bb|c=; _oauth2_proxy=x; ${NOM}_csrf=z`, NOM)).toBe(`${NOM}=a%2Bb|c=`);
});

test("relaie une session découpée", () => {
  expect(cookieDeSession(`${NOM}_0=a; x=1; ${NOM}_1=b`, NOM)).toBe(`${NOM}_0=a; ${NOM}_1=b`);
});

test("rend null sans session", () => {
  expect(cookieDeSession(null, NOM)).toBeNull();
  expect(cookieDeSession("autre=1; sansvaleur", NOM)).toBeNull();
});

test("reprend un identifiant valide et remplace les autres", () => {
  expect(identifiantDeRequete("abc-123")).toBe("abc-123");
  for (const mauvais of [null, "", "a b", "a\nb", "x".repeat(65)]) {
    expect(identifiantDeRequete(mauvais)).toMatch(/^[0-9a-f-]{36}$/);
  }
});
