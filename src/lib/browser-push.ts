export type PushSupport = "ready" | "blocked" | "home_screen" | "unsupported";

const isAppleTouch = () =>
  /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);

export function pushSupport(): PushSupport {
  const isSupported = "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
  if (!isSupported) return isAppleTouch() ? "home_screen" : "unsupported";
  return Notification.permission === "denied" ? "blocked" : "ready";
}

const BROWSERS: [RegExp, string][] = [
  [/Edg/, "Edge"],
  [/OPR/, "Opera"],
  [/Firefox|FxiOS/, "Firefox"],
  [/Chrome|CriOS/, "Chrome"],
  [/Safari/, "Safari"],
];
const SYSTEMS: [RegExp, string][] = [
  [/iPhone/, "iPhone"],
  [/iPad/, "iPad"],
  [/Android/, "Android"],
  [/Windows/, "Windows"],
  [/Macintosh/, "macOS"],
  [/CrOS/, "ChromeOS"],
  [/Linux/, "Linux"],
];

export function browserName(): string {
  const find = (names: [RegExp, string][]) => names.find(([pattern]) => pattern.test(navigator.userAgent))?.[1];
  const browser = find(BROWSERS) ?? "Navigateur";
  const system = /Macintosh/.test(navigator.userAgent) && isAppleTouch() ? "iPad" : find(SYSTEMS);
  return system ? `${browser} sur ${system}` : browser;
}

async function endpointHash({ endpoint }: PushSubscription): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(endpoint));
  return Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

export async function currentEndpointHash(): Promise<string | null> {
  const registration = await navigator.serviceWorker.getRegistration("/");
  const subscription = await registration?.pushManager.getSubscription();
  return subscription ? endpointHash(subscription) : null;
}

function decodeKey(key: string): Uint8Array<ArrayBuffer> {
  const binary = atob(key.replaceAll("-", "+").replaceAll("_", "/"));
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

const isSameKey = (used: ArrayBuffer | null, expected: Uint8Array) =>
  used !== null && new Uint8Array(used).join() === expected.join();

type SubscribeResult =
  | { ok: true; params: { endpoint: string; p256dh: string; auth: string } }
  | { ok: false; reason: "denied" | "dismissed" | "failed" };

/** Call it directly from a user gesture, or Safari refuses to ask for the permission. */
export async function subscribeBrowser(publicKey: string): Promise<SubscribeResult> {
  try {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return { ok: false, reason: permission === "denied" ? "denied" : "dismissed" };

    await navigator.serviceWorker.register(new URL("./service-worker.js", import.meta.url), {
      scope: "/",
      updateViaCache: "none",
    });
    const { pushManager } = await navigator.serviceWorker.ready;
    const applicationServerKey = decodeKey(publicKey);
    const existing = await pushManager.getSubscription();
    // A subscription is tied to the server key it was created with.
    if (existing && !isSameKey(existing.options.applicationServerKey, applicationServerKey)) {
      await existing.unsubscribe();
    }
    const subscription = await pushManager.subscribe({ userVisibleOnly: true, applicationServerKey });
    const { endpoint, keys } = subscription.toJSON();
    if (!endpoint || !keys?.p256dh || !keys.auth) return { ok: false, reason: "failed" };
    return { ok: true, params: { endpoint, p256dh: keys.p256dh, auth: keys.auth } };
  } catch {
    return { ok: false, reason: "failed" };
  }
}
