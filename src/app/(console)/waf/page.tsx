import type { Metadata } from "next";
import { Garde } from "@/components/garde";
import { Echec, Vide } from "@/components/messages";
import { Page } from "@/components/page";
import { TableFiltrable } from "@/components/table-filtrable";
import { lireWafs } from "@/lib/api";
import type { Moi } from "@/lib/api/schemas";
import { dateEnToutesLettres, etatWaf } from "@/lib/libelles";

export const metadata: Metadata = { title: "WAF" };

export default function PageWafs() {
  return <Garde titre="WAF">{(moi) => <Liste moi={moi} />}</Garde>;
}

async function Liste({ moi }: { moi: Moi }) {
  const wafs = await lireWafs();
  if (!wafs.ok) {
    return (
      <Page titre="WAF">
        <Echec echec={wafs} quoi="Liste des WAF" />
      </Page>
    );
  }
  if (wafs.data.items.length === 0) {
    return (
      <Page titre="WAF">
        <Vide titre="Aucun WAF">
          {process.env.DEMANDE_URL ? (
            <a href={process.env.DEMANDE_URL}>Faites une demande à secops</a>
          ) : (
            "Faites une demande à secops"
          )}
          .
        </Vide>
      </Page>
    );
  }

  const secops = moi.role === "secops";
  const avecStartup = secops || moi.startups.length > 1;
  return (
    <Page titre="WAF" sousTitre={`Relevé du ${dateEnToutesLettres(wafs.data.checked_at)}`}>
      <TableFiltrable
        filtre={secops ? "Filtrer par app, startup ou domaine" : undefined}
        aucun="Aucun WAF ne correspond à ce filtre"
        colonnes={["App", ...(avecStartup ? ["Startup"] : []), "État", "Domaines", "Écarts"]}
        lignes={wafs.data.items.map((waf) => ({
          cle: `${waf.app}/${waf.stage}`,
          nom: waf.app,
          precision: waf.stage,
          href: `/waf/${encodeURIComponent(waf.app)}`,
          cellules: [
            ...(avecStartup ? [waf.startup ?? "Non attribuée"] : []),
            etatWaf(waf),
            waf.hosts.join(", ") || "Aucun",
            waf.gaps.length === 0 ? "Aucun" : { libelle: String(waf.gaps.length), ton: "attention" },
          ],
        }))}
      />
    </Page>
  );
}
