import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/button-link";
import { FilterableTable } from "@/components/filterable-table";
import { Guard } from "@/components/guard";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import { Page } from "@/components/page";
import { FleetSections } from "@/components/waf/fleet";
import { getWafs } from "@/lib/api";
import type { Me } from "@/lib/api/schemas";
import { formatDate, wafStatus } from "@/lib/labels";
import { isSecops } from "@/lib/roles";

export const metadata: Metadata = { title: "WAF" };

export default function WafsPage() {
  return <Guard title="WAF">{(me) => <WafList me={me} />}</Guard>;
}

async function WafList({ me }: { me: Me }) {
  const actions = isSecops(me) && <ButtonLink href="/waf-check">Ajouter un WAF</ButtonLink>;
  const wafs = await getWafs();
  if (!wafs.ok) {
    return (
      <Page title="WAF">
        <FailureMessage failure={wafs} subject="Liste des WAF" />
      </Page>
    );
  }
  const fleet = wafs.data.fleet && <FleetSections fleet={wafs.data.fleet} />;
  if (wafs.data.items.length === 0) {
    return (
      <Page title="WAF" actions={actions}>
        <EmptyMessage title="Aucun WAF">
          {isSecops(me) ? (
            <Link href="/waf-check">Ajoutez un WAF</Link>
          ) : process.env.DEMANDE_OPS_URL ? (
            <a href={process.env.DEMANDE_OPS_URL}>Faites une demande à secops</a>
          ) : (
            "Faites une demande à secops"
          )}
          .
        </EmptyMessage>
        {fleet}
      </Page>
    );
  }

  const showStartup = isSecops(me) || me.startups.length > 1;
  return (
    <Page title="WAF" subtitle={`Relevé du ${formatDate(wafs.data.checked_at)}`} actions={actions}>
      <FilterableTable
        filterLabel={isSecops(me) ? "Filtrer par app, startup ou domaine" : undefined}
        noMatch="Aucun WAF ne correspond à ce filtre"
        columns={["App", ...(showStartup ? ["Startup"] : []), "État", "Domaines", "Écarts"]}
        rows={wafs.data.items.map((waf) => ({
          key: `${waf.app}/${waf.stage}`,
          name: waf.app,
          detail: waf.stage,
          href: `/waf/${encodeURIComponent(waf.app)}`,
          cells: [
            ...(showStartup ? [waf.startup ?? "Non attribuée"] : []),
            wafStatus(waf),
            waf.hosts.length === 0 ? ["Aucun"] : waf.hosts,
            waf.gaps.length === 0 ? "Aucun" : { label: String(waf.gaps.length), tone: "warning" },
          ],
        }))}
      />
      {fleet}
    </Page>
  );
}
