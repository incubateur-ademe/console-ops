import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ConformityProblems } from "@/components/conformity-problems";
import { Guard } from "@/components/guard";
import { FailureMessage } from "@/components/messages";
import { SourceButton } from "@/components/operations/source-buttons";
import { Field, Fields, Page } from "@/components/page";
import { StatusBadge } from "@/components/status-badge";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getApps } from "@/lib/api";
import { CONFORMITY, formatDate, PLATFORM, regionLabel, SOURCE } from "@/lib/labels";
import { decodeSegment } from "@/lib/segment";
import { cn } from "@/lib/utils";

const PARENT = { label: "Apps", href: "/apps" };

export async function generateMetadata({ params }: PageProps<"/apps/[name]">): Promise<Metadata> {
  return { title: decodeSegment((await params).name) };
}

export default async function AppPage({ params }: PageProps<"/apps/[name]">) {
  const name = decodeSegment((await params).name);
  return <Guard title={name}>{() => <AppDetails name={name} />}</Guard>;
}

async function AppDetails({ name }: { name: string }) {
  const apps = await getApps();
  if (!apps.ok) {
    return (
      <Page title={name} parent={PARENT}>
        <FailureMessage failure={apps} subject="Détail de l'app" />
      </Page>
    );
  }
  const app = apps.data.items.find((a) => a.name === name);
  if (!app) notFound();

  return (
    <Page
      title={app.name}
      parent={PARENT}
      subtitle={[
        PLATFORM[app.platform],
        app.environment,
        app.startup ? `startup ${app.startup}` : "startup non attribuée",
      ]
        .filter(Boolean)
        .join(", ")}
    >
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Source de logs</h2>
          </CardTitle>
          {app.platform === "scalingo" && app.startup && (
            <CardAction>
              <SourceButton name={app.name} startup={app.startup} status={app.source.status} />
            </CardAction>
          )}
        </CardHeader>
        <CardContent>
          <Fields>
            <Field name="État">
              <StatusBadge {...SOURCE[app.source.status]} />
            </Field>
            <Field name="Dernière ligne reçue">
              {app.source.last_line_at ? formatDate(app.source.last_line_at) : "Aucune"}
            </Field>
            {app.region && <Field name="Région">{regionLabel(app.region)}</Field>}
            {app.grafana_url && (
              <Field name="Logs">
                <a href={app.grafana_url} className="underline underline-offset-4">
                  Ouvrir dans Grafana
                </a>
              </Field>
            )}
          </Fields>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Logs applicatifs</h2>
          </CardTitle>
          <CardAction>
            <Link href="/log-check" className={cn(buttonVariants({ variant: "outline" }))}>
              Contrôler une ligne
            </Link>
          </CardAction>
        </CardHeader>
        <CardContent>
          <Fields>
            <Field name="État">
              <StatusBadge {...CONFORMITY[app.conformity.status]} />
            </Field>
            {app.conformity.checked_at && (
              <Field name="Dernier contrôle">{formatDate(app.conformity.checked_at)}</Field>
            )}
            {app.conformity.problems.length > 0 && (
              <Field name="À corriger">
                <ConformityProblems problems={app.conformity.problems} />
              </Field>
            )}
          </Fields>
        </CardContent>
      </Card>
    </Page>
  );
}
