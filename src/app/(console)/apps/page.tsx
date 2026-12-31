import type { Metadata } from "next";
import Link from "next/link";
import { FilterableTable } from "@/components/filterable-table";
import { Guard } from "@/components/guard";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import { ConnectAppButton } from "@/components/operations/source-buttons";
import { Page } from "@/components/page";
import { getApps } from "@/lib/api";
import type { Me } from "@/lib/api/schemas";
import { CONFORMITY, formatDate, PLATFORM, SOURCE } from "@/lib/labels";

export const metadata: Metadata = { title: "Apps" };

export default function AppsPage() {
  return (
    <Guard title="Apps">
      {(me) => (
        <Page title="Apps" actions={<ConnectAppButton ownStartups={me.role === "secops" ? null : me.startups} />}>
          <AppList me={me} />
        </Page>
      )}
    </Guard>
  );
}

async function AppList({ me }: { me: Me }) {
  const apps = await getApps();
  if (!apps.ok) return <FailureMessage failure={apps} subject="Liste des apps" />;
  if (apps.data.items.length === 0) {
    return (
      <EmptyMessage title="Aucune app">
        {me.role === "secops" ? (
          <>
            Branchez une app Scalingo ou{" "}
            <Link href="/platforms" className="underline underline-offset-4">
              une plateforme
            </Link>
            .
          </>
        ) : (
          "Branchez une app Scalingo. Pour une autre plateforme, contactez secops."
        )}
      </EmptyMessage>
    );
  }

  const isSecops = me.role === "secops";
  const showStartup = isSecops || me.startups.length > 1;
  return (
    <FilterableTable
      filterLabel={isSecops ? "Filtrer par app, startup ou plateforme" : undefined}
      noMatch="Aucune app ne correspond à ce filtre"
      columns={[
        "App",
        ...(showStartup ? ["Startup"] : []),
        "Source de logs",
        "Logs applicatifs",
        "Dernière ligne reçue",
      ]}
      rows={apps.data.items.map((app) => ({
        key: `${app.platform}/${app.name}`,
        name: app.name,
        detail: [PLATFORM[app.platform], app.environment].filter(Boolean).join(", "),
        href: `/apps/${encodeURIComponent(app.name)}`,
        cells: [
          ...(showStartup ? [app.startup ?? "Non attribuée"] : []),
          SOURCE[app.source.status],
          CONFORMITY[app.conformity.status],
          app.source.last_line_at ? formatDate(app.source.last_line_at) : "Aucune",
        ],
      }))}
    />
  );
}
