import { createECDH, createHash } from "node:crypto";
import { added, type Draft, invalid, problem, type Reply, removed } from "./mock-replies.ts";

export type PushParams = { endpoint?: string; p256dh?: string; auth?: string };
export type MockPush = { user: string; name: string; startup: string | null; created_at: string; endpoint: string };
type PushRequest = { action: string; startup: string | null; target: string; params?: PushParams };

export const PUSH_OUT_OF_SERVICE = { detail: "Les notifications du navigateur ne sont pas encore en service." };

export const PUSH_PUBLIC_KEY = createECDH("prime256v1").generateKeys("base64url");

const PUSH_HOSTS = [
  /^fcm\.googleapis\.com$/,
  /\.push\.services\.mozilla\.com$/,
  /\.push\.apple\.com$/,
  /\.notify\.windows\.com$/,
];

export const mockPushSubscriptions = (): MockPush[] => [
  {
    user: "sacha",
    name: "Firefox sur Linux",
    startup: "potager",
    created_at: "2026-12-03T09:15:00Z",
    endpoint: "https://updates.push.services.mozilla.com/wpush/v2/example",
  },
  {
    user: "camille",
    name: "Edge sur Windows",
    startup: null,
    created_at: "2026-12-10T14:40:00Z",
    endpoint: "https://example.notify.windows.com/w/example",
  },
];

export const pushView = ({ name, startup, created_at, endpoint }: MockPush) => ({
  name,
  startup,
  created_at,
  endpoint_hash: createHash("sha256").update(endpoint).digest("hex"),
});

function isPushService(endpoint: string): boolean {
  if (!URL.canParse(endpoint)) return false;
  const { protocol, hostname } = new URL(endpoint);
  return protocol === "https:" && PUSH_HOSTS.some((host) => host.test(hostname));
}

export function draftPush(request: PushRequest, user: string, subscriptions: MockPush[]): Draft | Reply {
  const { action, startup, target, params } = request;
  if (process.env.OUTAGE === "push") return problem(503, "upstream_unavailable", PUSH_OUT_OF_SERVICE);
  if (!target.trim() || target.length > 128) return invalid("target", "Un nom de 1 à 128 caractères est attendu.");
  const existing = subscriptions.find((s) => s.user === user && s.startup === startup && s.name === target);
  const scope = startup ?? "toutes les startups";

  if (action === "push.subscribe") {
    const { endpoint = "", p256dh, auth } = params ?? {};
    if (!isPushService(endpoint)) {
      return invalid("params.endpoint", "Ce service de notifications n'est pas pris en charge.");
    }
    if (!p256dh || !auth) return invalid("params.p256dh", "Les clés de l'abonnement sont obligatoires.");
    return {
      changes: [
        existing
          ? { label: "Abonnement", before: "en place", after: "remplacé" }
          : added("Notifications", `${target}, ${scope}`),
      ],
      notes: [],
      confirmation: null,
      steps: ["Enregistrement de l'abonnement"],
      apply: () => {
        if (existing) subscriptions.splice(subscriptions.indexOf(existing), 1);
        subscriptions.push({ user, name: target, startup, created_at: new Date().toISOString(), endpoint });
      },
    };
  }
  if (action !== "push.unsubscribe") return invalid("action", "Cette action n'existe pas.");
  if (!existing) return problem(404, "not_found");
  return {
    changes: [removed("Notifications", `${target}, ${scope}`)],
    notes: [],
    confirmation: null,
    steps: ["Suppression de l'abonnement"],
    apply: () => {
      subscriptions.splice(subscriptions.indexOf(existing), 1);
    },
  };
}
