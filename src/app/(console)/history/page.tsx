import type { Metadata } from "next";
import { Suspense } from "react";
import { Guard } from "@/components/guard";
import { Loading } from "@/components/loading";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import { RollbackButton } from "@/components/operations/rollback-button";
import { Page } from "@/components/page";
import { Pager } from "@/components/pager";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { getHistory } from "@/lib/api";
import type { Me } from "@/lib/api/schemas";
import { actionLabel, formatDate, resultStatus } from "@/lib/labels";

export const metadata: Metadata = { title: "Historique" };

export default async function HistoryPage({ searchParams }: PageProps<"/history">) {
  const { cursor } = await searchParams;
  return (
    <Guard title="Historique">
      {(me) => (
        <Page title="Historique" subtitle="30 derniers jours">
          <Suspense key={String(cursor)} fallback={<Loading />}>
            <Entries me={me} cursor={typeof cursor === "string" ? cursor : undefined} />
          </Suspense>
        </Page>
      )}
    </Guard>
  );
}

async function Entries({ me, cursor }: { me: Me; cursor?: string }) {
  const history = await getHistory(cursor);
  if (!history.ok) return <FailureMessage failure={history} subject="Historique" />;
  const { items, next_cursor } = history.data;
  const showStartup = me.role === "secops" || me.startups.length > 1;
  const showRollback = me.role === "secops" && items.some((entry) => entry.revertible && entry.commit);

  return (
    <>
      {items.length === 0 ? (
        <EmptyMessage title={cursor || next_cursor ? "Aucune action sur cette page" : "Aucune action"} />
      ) : (
        <ResponsiveTable
          columns={[
            "Date",
            "Auteur",
            ...(showStartup ? ["Startup"] : []),
            "Action",
            "Résultat",
            ...(showRollback ? ["Retour arrière"] : []),
          ]}
        >
          {items.map((entry, i) => (
            <ResponsiveRow key={entry.revertible && entry.commit ? entry.commit : i} className="align-top">
              <ResponsiveCell label="Date" className="min-w-32 whitespace-normal">
                {formatDate(entry.timestamp)}
              </ResponsiveCell>
              <ResponsiveCell label="Auteur">{entry.actor || "Inconnu"}</ResponsiveCell>
              {showStartup && <ResponsiveCell label="Startup">{entry.startup ?? "Non attribuée"}</ResponsiveCell>}
              <ResponsiveCell label="Action" className="min-w-48 whitespace-normal">
                <p>{actionLabel(entry.action) || "Inconnue"}</p>
                {entry.target && <p className="text-muted-foreground text-xs break-all">{entry.target}</p>}
                {entry.details && <p className="text-muted-foreground text-xs wrap-anywhere">{entry.details}</p>}
              </ResponsiveCell>
              <ResponsiveCell label="Résultat">
                <StatusBadge {...resultStatus(entry.result)} />
              </ResponsiveCell>
              {showRollback &&
                (entry.revertible && entry.commit ? (
                  <ResponsiveCell label="Retour arrière">
                    <RollbackButton commit={entry.commit} action={actionLabel(entry.action)} />
                  </ResponsiveCell>
                ) : (
                  <ResponsiveCell className="max-md:hidden">{null}</ResponsiveCell>
                ))}
            </ResponsiveRow>
          ))}
        </ResponsiveTable>
      )}
      <Pager label="Pages d'historique" href="/history" cursor={cursor} nextCursor={next_cursor} />
    </>
  );
}
