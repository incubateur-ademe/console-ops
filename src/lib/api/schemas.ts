import { z } from "zod";

const date = z.iso.datetime({ offset: true });

export const Me = z.object({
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

export const WafEvent = z.object({
  timestamp: date,
  app: z.string(),
  client_ip: z.string(),
  method: z.string(),
  path: z.string(),
  status: z.number(),
  blocked: z.boolean(),
  rules: z.array(
    z.object({
      id: z.number().int(),
      message: z.string(),
      field: z.string().nullable(),
      excerpt: z.string().nullable(),
    }),
  ),
});
export const WafEvents = z.object({
  items: z.array(WafEvent),
  next_cursor: z.string().nullable(),
});

export const Name = z.object({
  name: z.string(),
  sources: z.array(z.string()),
  startups: z.array(z.string()),
  match: z.string(),
});
export const Names = z.object({ items: z.array(Name) });

export type Name = z.infer<typeof Name>;

export const Problem = z.object({ code: z.string(), request_id: z.string().optional() });

export type Me = z.infer<typeof Me>;
export type App = z.infer<typeof App>;
export type Waf = z.infer<typeof Waf>;
export type WafEvent = z.infer<typeof WafEvent>;

export const HistoryEntry = z.object({
  timestamp: date,
  source: z.string(),
  actor: z.string(),
  action: z.string(),
  startup: z.string().nullable(),
  target: z.string(),
  result: z.string(),
  details: z.string().optional(),
});
export const History = z.object({
  items: z.array(HistoryEntry),
  next_cursor: z.string().nullable(),
});
