import { Field, Fields, Section } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import type { DnsRecord, RateLimits, WafDetails, WafInstance, WafRepo } from "@/lib/api/schemas";
import { checklistStatus, formatDate, formatNumber, plural, rateLimitLabel, shareLabel } from "@/lib/labels";
import { cn } from "@/lib/utils";

const LINK = "underline underline-offset-4";

export function TextList({ texts, className }: { texts: string[]; className?: string }) {
  return (
    <ul className={cn("flex flex-col gap-1 wrap-anywhere", className)}>
      {texts.map((text, i) => (
        <li key={i}>{text}</li>
      ))}
    </ul>
  );
}

export function RateLimitZones({ zones }: { zones: RateLimits["zones"] }) {
  return (
    <Section title="Limites de débit par zone">
      <ResponsiveTable columns={["Zone", "Chemins", "Méthodes", "Limite", "Raison"]}>
        {zones.map((zone, i) => (
          <ResponsiveRow key={i} className="align-top">
            <ResponsiveCell label="Zone" className="max-md:wrap-anywhere">
              {zone.name}
            </ResponsiveCell>
            <ResponsiveCell label="Chemins" className="whitespace-normal md:min-w-32">
              <TextList texts={zone.paths} />
            </ResponsiveCell>
            <ResponsiveCell label="Méthodes">{zone.methods.join(", ") || "Toutes"}</ResponsiveCell>
            <ResponsiveCell label="Limite">{rateLimitLabel(zone)}</ResponsiveCell>
            <ResponsiveCell label="Raison" className="wrap-anywhere whitespace-normal">
              {zone.reason}
            </ResponsiveCell>
          </ResponsiveRow>
        ))}
      </ResponsiveTable>
    </Section>
  );
}

export function DnsRecords({ records }: { records: DnsRecord[] }) {
  return (
    <Section title="DNS">
      <ResponsiveTable columns={["Domaine", "Type", "Valeur", "Cloudflare", "État"]}>
        {records.map((record, i) => (
          <ResponsiveRow key={i} className="align-top">
            <ResponsiveCell label="Domaine" className="wrap-anywhere whitespace-normal">
              {record.host}
            </ResponsiveCell>
            <ResponsiveCell label="Type">{record.type}</ResponsiveCell>
            <ResponsiveCell label="Valeur" className="wrap-anywhere whitespace-normal md:min-w-32">
              {record.value}
            </ResponsiveCell>
            <ResponsiveCell label="Cloudflare" className="whitespace-normal">
              {record.cloudflare}
            </ResponsiveCell>
            <ResponsiveCell
              label="État"
              className={cn("wrap-anywhere whitespace-normal md:min-w-40", !record.valid && "text-destructive-text")}
            >
              {record.state}
            </ResponsiveCell>
          </ResponsiveRow>
        ))}
      </ResponsiveTable>
    </Section>
  );
}

export function Checklist({ steps }: { steps: WafDetails["checklist"] }) {
  return (
    <Section title="Mise en service">
      <ResponsiveTable columns={["Étape", "État", "Détail"]}>
        {steps.map((step, i) => (
          <ResponsiveRow key={i} className="align-top">
            <ResponsiveCell label="Étape" className="wrap-anywhere whitespace-normal">
              {step.name}
            </ResponsiveCell>
            <ResponsiveCell label="État">
              <StatusBadge {...checklistStatus(step.status)} />
            </ResponsiveCell>
            <ResponsiveCell label="Détail" className="wrap-anywhere whitespace-normal">
              {step.detail || "Aucun"}
            </ResponsiveCell>
          </ResponsiveRow>
        ))}
      </ResponsiveTable>
    </Section>
  );
}

export function Instances({ instances }: { instances: WafInstance[] }) {
  return (
    <Section title="VM">
      <ResponsiveTable columns={["VM", "IP", "Ressource", "Trafic sur 24 heures", "Liens"]}>
        {instances.map((instance) => (
          <ResponsiveRow key={instance.vm} className="align-top">
            <ResponsiveCell label="VM">{instance.vm}</ResponsiveCell>
            <ResponsiveCell label="IP">{instance.ip}</ResponsiveCell>
            <ResponsiveCell label="Ressource" className="wrap-anywhere whitespace-normal">
              {instance.resource}
            </ResponsiveCell>
            <ResponsiveCell label="Trafic sur 24 heures" className="whitespace-normal">
              <Traffic traffic={instance.traffic_24h} />
            </ResponsiveCell>
            <ResponsiveCell label="Liens">
              <InstanceLinks instance={instance} />
            </ResponsiveCell>
          </ResponsiveRow>
        ))}
      </ResponsiveTable>
    </Section>
  );
}

function Traffic({ traffic }: { traffic: WafInstance["traffic_24h"] }) {
  if (!traffic) return "Aucune donnée";
  const { requests, status_403, status_429, status_5xx } = traffic;
  const share = (count: number) => `${formatNumber(count)}${count > 0 ? ` (${shareLabel(count, requests)})` : ""}`;
  return (
    <>
      <p>{plural(requests, "requête")}</p>
      <ul className="text-muted-foreground">
        <li>403 : {share(status_403)}</li>
        <li>429 : {share(status_429)}</li>
        <li>5xx : {share(status_5xx)}</li>
      </ul>
    </>
  );
}

function InstanceLinks({ instance }: { instance: WafInstance }) {
  const links = [
    { label: "Logs", href: instance.logs_url },
    { label: "Refus", href: instance.refusals_url },
    { label: "Graphiques", href: instance.graphs_url },
  ].filter(({ href }) => href);
  if (links.length === 0) return "Aucun";
  return (
    <ul className="flex flex-col gap-1">
      {links.map(({ label, href }) => (
        <li key={label}>
          <a href={href} aria-label={`${label} de ${instance.vm}`} className={LINK}>
            {label}
          </a>
        </li>
      ))}
    </ul>
  );
}

export function Repo({ repo }: { repo: WafRepo }) {
  const { name, branch, folder, commit, pull_request: pull, lint, errors } = repo;
  const title = pull && `${pull.number ? `#${pull.number} ` : ""}${pull.title}`;
  return (
    <Section title="Dépôt de l'app">
      <Fields>
        <Field name="Dépôt">{name}</Field>
        <Field name="Branche">{branch}</Field>
        <Field name="Dossier">{folder}</Field>
        {commit && (
          <Field name="Commit">
            <code>{commit.slice(0, 7)}</code>
          </Field>
        )}
        {pull && (
          <Field name="Dernier changement">
            {pull.url ? (
              <a href={pull.url} className={LINK}>
                {title}
              </a>
            ) : (
              title
            )}
            <p className="text-muted-foreground">
              {[pull.author, pull.committed_at && formatDate(pull.committed_at)].filter(Boolean).join(", ")}
            </p>
          </Field>
        )}
        {lint.length > 0 && (
          <Field name="Erreurs de lint">
            <TextList texts={lint} className="text-destructive-text" />
          </Field>
        )}
        {errors.length > 0 && (
          <Field name="Erreurs de lecture">
            <TextList texts={errors} className="text-destructive-text" />
          </Field>
        )}
      </Fields>
    </Section>
  );
}

export function Notes({ notes }: { notes: string[] }) {
  return (
    <details className="rounded-lg border text-sm">
      <summary className="focus-visible:ring-ring/50 cursor-pointer rounded-lg px-3 py-2 outline-none focus-visible:ring-3">
        {plural(notes.length, "note")} d&apos;audit
      </summary>
      <TextList texts={notes} className="list-disc p-3 pt-1 pl-8" />
    </details>
  );
}
