import type { Metadata } from "next";
import { Guard } from "@/components/guard";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import { SetCeilingButton } from "@/components/operations/ceiling-button";
import { Page } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { getCeilings } from "@/lib/api";
import type { Me } from "@/lib/api/schemas";
import { ceilingStatus, formatNumber } from "@/lib/labels";
import { isSecops } from "@/lib/roles";

export const metadata: Metadata = { title: "Plafonds" };

export default function CeilingsPage() {
  return <Guard title="Plafonds">{(me) => <Ceilings me={me} />}</Guard>;
}

async function Ceilings({ me }: { me: Me }) {
  const ceilings = await getCeilings();
  if (!ceilings.ok) {
    return (
      <Page title="Plafonds">
        <FailureMessage failure={ceilings} subject="Plafonds" />
      </Page>
    );
  }
  const { items, tiers } = ceilings.data;
  return (
    <Page
      title="Plafonds"
      subtitle="En lignes par minute, toutes les apps de la startup réunies. Les lignes au-delà du palier sont perdues."
    >
      {items.length === 0 ? (
        <EmptyMessage title="Aucune startup">Prévenez secops si la vôtre manque.</EmptyMessage>
      ) : (
        <ResponsiveTable columns={["Startup", "Débit actuel", "État", "Palier", "Palier maximal", "Actions"]}>
          {items.map((ceiling) => {
            const { startup, tier, max_tier, current_rate } = ceiling;
            const allowed = tiers.filter((value) => value <= max_tier && value !== tier);
            return (
              <ResponsiveRow key={startup}>
                <ResponsiveCell className="font-medium wrap-anywhere">{startup}</ResponsiveCell>
                <ResponsiveCell label="Débit actuel">
                  {current_rate === null ? "Inconnu" : formatNumber(current_rate)}
                </ResponsiveCell>
                <ResponsiveCell label="État">
                  <StatusBadge {...ceilingStatus(ceiling)} />
                </ResponsiveCell>
                <ResponsiveCell label="Palier">{formatNumber(tier)}</ResponsiveCell>
                <ResponsiveCell label="Palier maximal">{formatNumber(max_tier)}</ResponsiveCell>
                <ResponsiveCell label="Actions" className="md:whitespace-normal">
                  <div className="flex flex-wrap gap-2">
                    {allowed.length > 0 && <SetCeilingButton action="ceiling.set" startup={startup} tiers={allowed} />}
                    {isSecops(me) ? (
                      <SetCeilingButton
                        action="ceiling.set_max"
                        startup={startup}
                        tiers={tiers.filter((value) => value !== max_tier)}
                      />
                    ) : (
                      tier === max_tier &&
                      tiers.some((value) => value > max_tier) && (
                        <span className="text-muted-foreground">Demandez à secops un palier supérieur.</span>
                      )
                    )}
                  </div>
                </ResponsiveCell>
              </ResponsiveRow>
            );
          })}
        </ResponsiveTable>
      )}
    </Page>
  );
}
