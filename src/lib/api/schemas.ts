import { z } from "zod";

const date = z.iso.datetime({ offset: true });

export const Me = z.object({
  user: z.string(),
  role: z.enum(["secops", "team", "member", "none"]),
  startups: z.array(z.string()),
});

const ConformityProblem = z.object({ field: z.string().nullable(), message: z.string() });

export const App = z.object({
  name: z.string(),
  startup: z.string().nullable(),
  platform: z.enum(["scalingo", "coolify", "scaleway"]),
  region: z.string().optional(),
  environment: z.string().optional(),
  source: z.object({
    status: z.enum(["connected", "disconnected", "silent"]),
    last_line_at: date.nullable(),
  }),
  conformity: z.object({
    status: z.enum(["conform", "not_conform", "no_logs"]),
    problems: z.array(ConformityProblem),
    checked_at: date.optional(),
  }),
  grafana_url: z.url({ protocol: /^https$/ }).optional(),
});
export const Apps = z.object({ items: z.array(App) });

export const LOG_LINE_MAX_LENGTH = 65_536;
export const LogLine = z.string().trim().max(LOG_LINE_MAX_LENGTH);
export const LogLineCheck = z.object({
  status: z.enum(["conform", "not_conform"]),
  problems: z.array(ConformityProblem),
});

export const SCALINGO_REGIONS = ["osc-fr1", "osc-secnum-fr1"] as const;
export const ScalingoRegion = z.enum(SCALINGO_REGIONS);
export type ScalingoRegion = z.infer<typeof ScalingoRegion>;

export const ScalingoApp = z.object({ name: z.string(), startups: z.array(z.string()), connected: z.boolean() });
export type ScalingoApp = z.infer<typeof ScalingoApp>;
export const ScalingoApps = z.object({ items: z.array(ScalingoApp) });

export const SCALEWAY_REGIONS = ["fr-par", "nl-ams", "pl-waw", "it-mil"] as const;
export const ScalewayRegion = z.enum(SCALEWAY_REGIONS);
export type ScalewayRegion = z.infer<typeof ScalewayRegion>;

const platform = {
  target: z.string(),
  startup: z.string(),
  status: z.enum(["waiting", "connected", "silent"]),
  connected_at: date,
  last_line_at: date.nullable(),
};
export const Platform = z.discriminatedUnion("platform", [
  z.object({ platform: z.literal("coolify"), ...platform }),
  z.object({ platform: z.literal("scaleway"), region: ScalewayRegion, ...platform }),
]);
export type Platform = z.infer<typeof Platform>;
export const Platforms = z.object({ items: z.array(Platform) });

export const InfraAlertSettings = z.strictObject({
  threshold: z.number().nullable(),
  for: z.string().regex(/^[0-9]+[smhd]$/),
  severity: z.string().max(32),
  message: z.string().max(1024),
  runbook: z.string().max(4096),
  query: z.string().max(4096),
});
export const InfraAlert = z.object({
  name: z.string(),
  editable: z.boolean(),
  state: z.string(),
  since: date.optional(),
  muted_until: date.nullable(),
  settings: z.object({
    threshold: z.number().nullable(),
    for: z.string(),
    severity: z.string(),
    message: z.string(),
    runbook: z.string(),
    query: z.string(),
  }),
});
export type InfraAlert = z.infer<typeof InfraAlert>;
export const InfraAlerts = z.object({ items: z.array(InfraAlert) });

export const MUTE_HOURS = [1, 4, 24] as const;

export const Ceiling = z.object({
  startup: z.string(),
  tier: z.number().int(),
  max_tier: z.number().int(),
  current_rate: z.number().nullable(),
});
export type Ceiling = z.infer<typeof Ceiling>;
export const Ceilings = z.object({ tiers: z.array(z.number().int()), items: z.array(Ceiling) });

export const ALERT_TEMPLATES = ["http_5xx_rate", "latency", "app_errors", "log_text", "no_logs"] as const;
export type AlertTemplate = (typeof ALERT_TEMPLATES)[number];

const alertSettings = {
  app: z.string(),
  threshold: z.number().nullable(),
  text: z.string().optional(),
  for_minutes: z.number(),
  recipients: z.array(z.string()),
};

export const Alert = z.object({
  id: z.string(),
  name: z.string(),
  startup: z.string(),
  enabled: z.boolean(),
  state: z.string(),
  since: date.optional(),
  value: z.number().optional(),
  settings: z.object({ ...alertSettings, template: z.string() }),
});
export type Alert = z.infer<typeof Alert>;
export const Alerts = z.object({ items: z.array(Alert) });

export const RECIPIENT_TYPES = ["teams", "mail", "webhook"] as const;
export type RecipientType = (typeof RECIPIENT_TYPES)[number];

export const Recipient = z.object({
  name: z.string(),
  startup: z.string(),
  type: z.string(),
  address_set: z.boolean(),
  used_by: z.array(z.string()),
});
export type Recipient = z.infer<typeof Recipient>;
export const Recipients = z.object({ items: z.array(Recipient) });

export const PushKey = z.object({ public_key: z.string() });

export const PushSubscriptionEntry = z.object({
  name: z.string(),
  /** `null` covers the alerts of every startup. */
  startup: z.string().nullable(),
  created_at: date,
  endpoint_hash: z.string(),
});
export type PushSubscriptionEntry = z.infer<typeof PushSubscriptionEntry>;
export const PushSubscriptions = z.object({ items: z.array(PushSubscriptionEntry) });

export const Credential = z.object({
  fields: z.array(z.object({ name: z.string(), value: z.string(), secret: z.boolean() })).min(1),
});
export type Credential = z.infer<typeof Credential>;

const texts = z.array(z.string()).default([]);
const link = z
  .url({ protocol: /^https$/ })
  .optional()
  .catch(undefined);

const RateLimit = z.object({ events: z.number(), window: z.string() });
export const RateLimits = z.object({
  default: RateLimit,
  zones: z.array(RateLimit.extend({ name: z.string(), paths: texts, methods: texts, reason: z.string() })).default([]),
});
export const DnsRecord = z.object({
  host: z.string(),
  type: z.string(),
  value: z.string(),
  cloudflare: z.string(),
  state: z.string(),
  valid: z.boolean(),
});
export const WafInstance = z.object({
  vm: z.string(),
  ip: z.string(),
  resource: z.string(),
  logs_url: link,
  refusals_url: link,
  graphs_url: link,
  traffic_24h: z
    .object({ requests: z.number(), status_403: z.number(), status_429: z.number(), status_5xx: z.number() })
    .optional(),
});
export const WafRepo = z.object({
  name: z.string(),
  branch: z.string(),
  folder: z.string(),
  commit: z.string().optional(),
  pull_request: z
    .object({
      number: z.number().optional(),
      url: link,
      title: z.string(),
      author: z.string(),
      committed_at: date.optional(),
    })
    .optional(),
  lint: texts,
  errors: texts,
});
export const WafDetails = z.object({
  platform: z.string(),
  mode_until: date.optional(),
  lock: z.string(),
  checklist: z.array(z.object({ name: z.string(), status: z.string(), detail: z.string().optional() })).default([]),
  instances: z.array(WafInstance).default([]),
  repo: WafRepo.optional(),
  notes: texts,
});
export const Fleet = z.object({
  stages: texts,
  repos_read_at: date.optional(),
  tasks: z
    .array(z.object({ name: z.string(), checked_at: date.optional(), gaps: z.number(), error: z.string().optional() }))
    .default([]),
  vms: z
    .array(
      z.object({
        name: z.string(),
        stage: z.string(),
        ip: z.string(),
        base: z.string(),
        load_balancer: z.string().optional(),
        resources: z.number(),
        gaps: texts,
      }),
    )
    .default([]),
  other_gaps: texts,
  errors: texts,
});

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
  gaps: texts,
  rate_limits: RateLimits.optional(),
  dns: z.array(DnsRecord).default([]),
  details: WafDetails.optional(),
});
export const Wafs = z.object({ checked_at: date, items: z.array(Waf), fleet: Fleet.optional() });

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

export const FieldError = z.object({ name: z.string(), message: z.string() });
export type FieldError = z.infer<typeof FieldError>;

export const Problem = z.object({
  code: z.string(),
  request_id: z.string().optional(),
  detail: z.string().optional().catch(undefined),
  operation_id: z.uuid().optional().catch(undefined),
  fields: z.array(FieldError).optional().catch(undefined),
});

export type ConformityProblem = z.infer<typeof ConformityProblem>;
export type LogLineCheck = z.infer<typeof LogLineCheck>;
export type Me = z.infer<typeof Me>;
export type App = z.infer<typeof App>;
export type Waf = z.infer<typeof Waf>;
export type RateLimits = z.infer<typeof RateLimits>;
export type DnsRecord = z.infer<typeof DnsRecord>;
export type WafDetails = z.infer<typeof WafDetails>;
export type WafInstance = z.infer<typeof WafInstance>;
export type WafRepo = z.infer<typeof WafRepo>;
export type Fleet = z.infer<typeof Fleet>;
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
  commit: z.string().optional(),
  revertible: z.boolean().default(false),
});
export const History = z.object({
  items: z.array(HistoryEntry),
  next_cursor: z.string().nullable(),
});

const target = z.string().max(128);
const pushTarget = { startup: z.string().nullable(), target };

const PlatformParams = z.discriminatedUnion("platform", [
  z.strictObject({ platform: z.literal("coolify") }),
  z.strictObject({ platform: z.literal("scaleway"), region: ScalewayRegion }),
]);
export type PlatformParams = z.infer<typeof PlatformParams>;
const platformRequest = { startup: z.string(), target: target.min(1), params: PlatformParams };

const VM_MAX_LENGTH = 32;
export const UPSTREAM_MAX_LENGTH = 2048;
const vm = z.string().min(1).max(VM_MAX_LENGTH);
const wafRequest = { startup: z.string().nullable(), target: target.min(1) };

const infraAlertRequest = { startup: z.null(), target: target.min(1) };
const ceilingRequest = {
  startup: z.string(),
  target: target.min(1),
  params: z.strictObject({ tier: z.number().int().min(1) }),
};

const alertTarget = { startup: z.string(), target: target.min(1) };
const alertRequest = {
  ...alertTarget,
  params: z.strictObject({ ...alertSettings, template: z.enum(ALERT_TEMPLATES) }),
};

export const PlanRequest = z.discriminatedUnion("action", [
  z.strictObject({
    action: z.literal("source.connect"),
    startup: z.string(),
    target,
    params: z.strictObject({ region: ScalingoRegion }).optional(),
  }),
  z.strictObject({ action: z.literal("source.disconnect"), startup: z.string(), target }),
  z.strictObject({
    action: z.literal("alias.set"),
    startup: z.null(),
    target,
    params: z.strictObject({ startups: z.array(z.string()) }),
  }),
  z.strictObject({ action: z.literal("alias.delete"), startup: z.null(), target }),
  z.strictObject({ action: z.literal("config.rollback"), startup: z.null(), target }),
  z.strictObject({ action: z.literal("platform.connect"), ...platformRequest }),
  z.strictObject({ action: z.literal("platform.disconnect"), ...platformRequest }),
  z.strictObject({
    action: z.literal("waf.set_upstream"),
    ...wafRequest,
    params: z.strictObject({ url: z.string().min(1).max(UPSTREAM_MAX_LENGTH) }),
  }),
  z.strictObject({ action: z.literal("waf.lock"), ...wafRequest, params: z.strictObject({}) }),
  z.strictObject({ action: z.literal("waf.check"), ...wafRequest, params: z.strictObject({ vm }) }),
  z.strictObject({ action: z.literal("waf.provision"), ...wafRequest, params: z.strictObject({ vm }) }),
  z.strictObject({
    action: z.literal("waf.deploy"),
    ...wafRequest,
    params: z.strictObject({ vm, force: z.boolean() }),
  }),
  z.strictObject({ action: z.literal("infra_alert.update"), ...infraAlertRequest, params: InfraAlertSettings }),
  z.strictObject({
    action: z.literal("infra_alert.mute"),
    ...infraAlertRequest,
    params: z.strictObject({ hours: z.literal(MUTE_HOURS) }),
  }),
  z.strictObject({ action: z.literal("infra_alert.unmute"), ...infraAlertRequest }),
  z.strictObject({ action: z.literal("ceiling.set"), ...ceilingRequest }),
  z.strictObject({ action: z.literal("ceiling.set_max"), ...ceilingRequest }),
  z.strictObject({ action: z.literal("alert.create"), ...alertRequest }),
  z.strictObject({ action: z.literal("alert.update"), ...alertRequest }),
  z.strictObject({ action: z.literal("alert.disable"), ...alertTarget }),
  z.strictObject({ action: z.literal("alert.enable"), ...alertTarget }),
  z.strictObject({ action: z.literal("alert.test"), ...alertTarget }),
  z.strictObject({ action: z.literal("alert.delete"), ...alertTarget }),
  z.strictObject({
    action: z.literal("recipient.create"),
    ...alertTarget,
    params: z.strictObject({ type: z.enum(RECIPIENT_TYPES), address: z.string() }),
  }),
  z.strictObject({ action: z.literal("recipient.delete"), ...alertTarget }),
  z.strictObject({
    action: z.literal("push.subscribe"),
    ...pushTarget,
    params: z.strictObject({
      endpoint: z.url().max(2048),
      p256dh: z.string().max(256),
      auth: z.string().max(64),
    }),
  }),
  z.strictObject({ action: z.literal("push.unsubscribe"), ...pushTarget }),
]);
export type PlanRequest = z.infer<typeof PlanRequest>;

export const Plan = z.object({
  id: z.uuid(),
  action: z.string(),
  target: z.string(),
  changes: z.array(z.object({ label: z.string(), before: z.string().nullable(), after: z.string().nullable() })),
  notes: z.array(z.string()),
  confirmation: z.string().nullable(),
  expires_at: date,
});
export type Plan = z.infer<typeof Plan>;

export const OperationRequest = z.strictObject({ plan_id: z.uuid(), confirmation: z.string().max(256).nullable() });
export type OperationRequest = z.infer<typeof OperationRequest>;

/** Each API keeps its own plans and operations. */
export const WriteApi = z.enum(["obs", "waf"]);
export type WriteApi = z.infer<typeof WriteApi>;
export const writeApiOf = (action: PlanRequest["action"]): WriteApi => (action.startsWith("waf.") ? "waf" : "obs");

export const WafAppRequest = z.strictObject({
  app: z.string().max(63),
  stage: z.enum(["preprod", "prod"]),
  platform: z.string().max(64),
  repo: z.string().max(256),
  branch: z.string().max(256),
  hosts: z.array(z.string().max(253)).min(1).max(50),
  canonical: z.string().max(253).optional(),
  edge: z.enum(["cloudflare", "proxy"]).optional(),
  edge_zones: z.array(z.string().max(253)).max(50).optional(),
  host_header: z.enum(["visitor", "upstream"]).optional(),
});
export type WafAppRequest = z.infer<typeof WafAppRequest>;

export const WafAppCheck = z.object({
  valid: z.boolean(),
  messages: z.array(z.string()),
  block: z.string().nullable(),
  inventory_url: z.url({ protocol: /^https$/ }).optional(),
  env_suffix: z.string().optional(),
  files: z.array(z.object({ path: z.string(), content: z.string() })).optional(),
  vms: z.array(z.object({ name: z.string(), ip: z.string(), resource: z.string() })).optional(),
  dns: z.array(z.object({ host: z.string(), type: z.string(), value: z.string(), cloudflare: z.string() })).optional(),
  next_steps: z.array(z.string()).optional(),
  changelog: z.array(z.object({ path: z.string(), text: z.string() })).optional(),
});
export type WafAppCheck = z.infer<typeof WafAppCheck>;

export const Operation = z.object({
  id: z.uuid(),
  action: z.string(),
  target: z.string(),
  status: z.string(),
  steps: z.array(z.object({ name: z.string(), result: z.string(), detail: z.string().optional() })),
  error: Problem.optional(),
});
export type Operation = z.infer<typeof Operation>;
