import { randomUUID } from "node:crypto";

const REQUEST_ID_FORMAT = /^[A-Za-z0-9-]{1,64}$/;

/**
 * oauth2-proxy splits a session that is too long into `<name>_0`, `<name>_1`…
 * The value is forwarded as is: decoding it would invalidate its signature.
 */
export function pickSessionCookie(header: string | null, name: string): string | null {
  const pairs = (header ?? "")
    .split(";")
    .map((pair) => pair.trim())
    .filter((pair) => {
      const key = pair.slice(0, pair.indexOf("="));
      return key === name || (key.startsWith(`${name}_`) && /^\d+$/.test(key.slice(name.length + 1)));
    });
  return pairs.length > 0 ? pairs.join("; ") : null;
}

export function resolveRequestId(received: string | null): string {
  return received && REQUEST_ID_FORMAT.test(received) ? received : randomUUID();
}

/** Next.js accepts a Server Action without an `Origin` header. Writes require one. */
export function isSameOrigin(received: Pick<Headers, "get">): boolean {
  const origin = received.get("origin") ?? "";
  const host = received.get("x-forwarded-host") ?? received.get("host");
  return URL.canParse(origin) && new URL(origin).host === host;
}
