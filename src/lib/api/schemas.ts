import { z } from "zod";

const date = z.iso.datetime({ offset: true });

export const Moi = z.object({
  user: z.string(),
  role: z.enum(["secops", "team", "member", "none"]),
  startups: z.array(z.string()),
});

export const App = z.object({
  name: z.string(),
  startup: z.string().nullable(),
  platform: z.enum(["scalingo", "coolify", "scaleway"]),
  environment: z.string().optional(),
  source: z.object({
    status: z.enum(["connected", "disconnected", "silent"]),
    last_line_at: date.nullable(),
  }),
  conformity: z.object({
    status: z.enum(["conform", "not_conform", "no_logs"]),
    problems: z.array(z.object({ field: z.string().nullable(), message: z.string() })),
    checked_at: date.optional(),
  }),
  grafana_url: z.url({ protocol: /^https$/ }).optional(),
});
export const Apps = z.object({ items: z.array(App) });

export const Waf = z.object({
  app: z.string(),
  startup: z.string().nullable(),
  stage: z.string(),
  hosts: z.array(z.string()),
  live: z.boolean(),
  mode: z.string(),
  paranoia_blocking: z.number().optional(),
  paranoia_detection: z.number().optional(),
  threshold: z.number().optional(),
  exclusions: z.array(z.object({ directive: z.string(), reason: z.string() })).default([]),
  instances: z.array(z.object({ vm: z.string(), served: z.string() })),
  gaps: z.array(z.string()),
});
export const Wafs = z.object({ checked_at: date, items: z.array(Waf) });

export const EvenementWaf = z.object({
  timestamp: date,
  app: z.string(),
  client_ip: z.string(),
  method: z.string(),
  path: z.string(),
  status: z.number(),
  blocked: z.boolean(),
  rules: z.array(
    z.object({
      id: z.string(),
      message: z.string(),
      field: z.string().nullable(),
      excerpt: z.string().nullable(),
    }),
  ),
});
export const EvenementsWaf = z.object({
  items: z.array(EvenementWaf),
  next_cursor: z.string().nullable(),
});

export const Probleme = z.object({ code: z.string(), request_id: z.string().optional() });

export type Moi = z.infer<typeof Moi>;
export type App = z.infer<typeof App>;
export type Waf = z.infer<typeof Waf>;
export type EvenementWaf = z.infer<typeof EvenementWaf>;
