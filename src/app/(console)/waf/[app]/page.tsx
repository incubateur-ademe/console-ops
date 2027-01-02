import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Guard } from "@/components/guard";
import { Loading } from "@/components/loading";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import {
  CheckWafButton,
  DeployWafButton,
  LockWafButton,
  ProvisionWafButton,
  SetUpstreamWafButton,
} from "@/components/operations/waf-buttons";
import { Field, Fields, Page } from "@/components/page";
import { Pager } from "@/components/pager";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checklist, DnsRecords, Instances, Notes, RateLimitZones, Repo } from "@/components/waf/sections";
import { getLastDayWafLogs, getWafs } from "@/lib/api";
import type { Waf } from "@/lib/api/schemas";
import { formatDate, lockStatus, rateLimitLabel, wafPlatformLabel, wafStatus } from "@/lib/labels";
import { isSecops } from "@/lib/roles";
import { decodeSegment } from "@/lib/segment";

const PARENT = { label: "WAF", href: "/waf" };

export async function generateMetadata({ params }: PageProps<"/waf/[app]">): Promise<Metadata> {
  return { title: `WAF ${decodeSegment((await params).app)}` };
}

export default async function WafPage({ params, searchParams }: PageProps<"/waf/[app]">) {
  const name = decodeSegment((await params).app);
  const { cursor } = await searchParams;
  return (
    <Guard title={name}>
      {(me) => (
        <Page title={name} parent={PARENT}>
          <Configuration name={name} canWrite={isSecops(me)} />
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Requêtes des dernières 24 heures</h2>
            <Suspense key={String(cursor)} fallback={<Loading />}>
              <Requests name={name} cursor={typeof cursor === "string" ? cursor : undefined} />
            </Suspense>
          </section>
        </Page>
      )}
    </Guard>
  );
}

async function Configuration({ name, canWrite }: { name: string; canWrite: boolean }) {
  const wafs = await getWafs();
  if (!wafs.ok) return <FailureMessage failure={wafs} subject="Configuration du WAF" />;
  const waf = wafs.data.items.find((w) => w.app === name);
  if (!waf) notFound();
  const { dns, rate_limits, details } = waf;
  return (
    <>
      <WafCard waf={waf} canWrite={canWrite} />
      {!!details?.checklist.length && <Checklist steps={details.checklist} />}
      {!!details?.instances.length && <Instances instances={details.instances} />}
      {dns.length > 0 && <DnsRecords records={dns} />}
      {!!rate_limits?.zones.length && <RateLimitZones zones={rate_limits.zones} />}
      {details?.repo && <Repo repo={details.repo} />}
      {!!details?.notes.length && <Notes notes={details.notes} />}
    </>
  );
}

function WafCard({ waf, canWrite }: { waf: Waf; canWrite: boolean }) {
  const paranoia = [
    waf.paranoia_blocking !== undefined && `blocage au niveau ${waf.paranoia_blocking}`,
    waf.paranoia_detection !== undefined && `détection au niveau ${waf.paranoia_detection}`,
  ].filter(Boolean);
  const { details } = waf;
  const defaultLimit = waf.rate_limits?.default;
  const canLock = waf.live && details?.platform === "scalingo" && details.lock !== "set";
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Configuration, {waf.stage}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Fields>
          <Field name="État">
            <StatusBadge {...wafStatus(waf)} />
          </Field>
          {details?.mode_until && <Field name="Fin du mode">{formatDate(details.mode_until)}</Field>}
          {details && (
            <>
              <Field name="Variable LOCK">
                <StatusBadge {...lockStatus(details.lock)} />
              </Field>
              <Field name="Plateforme">{wafPlatformLabel(details.platform)}</Field>
            </>
          )}
          <Field name="Domaines">{waf.hosts.join(", ") || "Aucun"}</Field>
          {paranoia.length > 0 && <Field name="Règles">OWASP CRS, {paranoia.join(", ")}</Field>}
          {waf.threshold !== undefined && <Field name="Seuil de blocage">{waf.threshold}</Field>}
          {!!defaultLimit?.events && <Field name="Limite de débit">{rateLimitLabel(defaultLimit)}</Field>}
          <Field name="Exclusions">
            {waf.exclusions.length === 0 ? (
              "Aucune"
            ) : (
              <ul className="flex flex-col gap-2">
                {waf.exclusions.map((e, i) => (
                  <li key={i}>
                    <code className="bg-muted rounded px-1 py-0.5 text-xs break-all">{e.directive}</code>
                    <p className="text-muted-foreground">{e.reason}</p>
                  </li>
                ))}
              </ul>
            )}
          </Field>
          {!details?.instances.length && (
            <Field name="VM prévues">{waf.instances.map((i) => i.vm).join(", ") || "Aucune"}</Field>
          )}
          <Field name="Écarts">
            {waf.gaps.length === 0 ? (
              "Aucun"
            ) : (
              <ul className="flex flex-col gap-1">
                {waf.gaps.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            )}
          </Field>
        </Fields>
        {canWrite && waf.instances.length > 0 && (
          <div className="flex flex-wrap gap-2">
            <SetUpstreamWafButton waf={waf} />
            <ProvisionWafButton waf={waf} />
            <DeployWafButton waf={waf} />
            <CheckWafButton waf={waf} />
            {canLock && <LockWafButton waf={waf} />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

const COLUMNS = ["Date", "IP", "Requête", "Règles", "Décision"];

async function Requests({ name, cursor }: { name: string; cursor?: string }) {
  const logs = await getLastDayWafLogs(name, cursor);
  if (!logs.ok) return <FailureMessage failure={logs} subject="Requêtes" />;
  const { items, next_cursor } = logs.data;
  const href = `/waf/${encodeURIComponent(name)}`;

  return (
    <>
      {items.length === 0 ? (
        <EmptyMessage title="Aucune requête relevée" />
      ) : (
        <ResponsiveTable columns={COLUMNS}>
          {items.map((event, i) => (
            <ResponsiveRow key={i} className="align-top">
              <ResponsiveCell label="Date" className="min-w-32 whitespace-normal">
                {formatDate(event.timestamp)}
              </ResponsiveCell>
              <ResponsiveCell label="IP">{event.client_ip}</ResponsiveCell>
              <ResponsiveCell label="Requête" className="min-w-36 break-all whitespace-normal md:max-w-72">
                {event.method} {event.path}
              </ResponsiveCell>
              <ResponsiveCell label="Règles" className="min-w-48 whitespace-normal">
                <ul className="flex flex-col gap-2">
                  {event.rules.map((rule, j) => (
                    <li key={j}>
                      {rule.id}, {rule.message}
                      {rule.field && (
                        <p className="text-muted-foreground text-xs break-all">
                          Champ {rule.field}, {rule.excerpt === null ? "valeur masquée" : `valeur ${rule.excerpt}`}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              </ResponsiveCell>
              <ResponsiveCell label="Décision">
                <StatusBadge
                  {...(event.blocked
                    ? { label: `Bloquée, ${event.status}`, tone: "error" }
                    : { label: `Laissée passer, ${event.status}`, tone: "neutral" })}
                />
              </ResponsiveCell>
            </ResponsiveRow>
          ))}
        </ResponsiveTable>
      )}
      <Pager label="Pages de requêtes" href={href} cursor={cursor} nextCursor={next_cursor} />
    </>
  );
}
