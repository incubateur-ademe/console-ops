import type { Metadata } from "next";
import { Garde } from "@/components/garde";
import { Echec, Vide } from "@/components/messages";
import { Page } from "@/components/page";
import { TableFiltrable } from "@/components/table-filtrable";
import { lireApps } from "@/lib/api";
import type { Moi } from "@/lib/api/schemas";
import { CONFORMITE, dateEnToutesLettres, PLATEFORME, SOURCE } from "@/lib/libelles";

export const metadata: Metadata = { title: "Apps" };

export default function PageApps() {
  return (
    <Garde titre="Apps">
      {(moi) => (
        <Page titre="Apps">
          <Liste moi={moi} />
        </Page>
      )}
    </Garde>
  );
}

async function Liste({ moi }: { moi: Moi }) {
  const apps = await lireApps();
  if (!apps.ok) return <Echec echec={apps} quoi="Liste des apps" />;
  if (apps.data.items.length === 0) {
    return <Vide titre="Aucune app">Demandez à secops d&apos;ajouter votre projet.</Vide>;
  }

  const secops = moi.role === "secops";
  const avecStartup = secops || moi.startups.length > 1;
  return (
    <TableFiltrable
      filtre={secops ? "Filtrer par app, startup ou plateforme" : undefined}
      aucun="Aucune app ne correspond à ce filtre"
      colonnes={[
        "App",
        ...(avecStartup ? ["Startup"] : []),
        "Source de logs",
        "Logs applicatifs",
        "Dernière ligne reçue",
      ]}
      lignes={apps.data.items.map((app) => ({
        cle: `${app.platform}/${app.name}`,
        nom: app.name,
        precision: [PLATEFORME[app.platform], app.environment].filter(Boolean).join(", "),
        href: `/apps/${encodeURIComponent(app.name)}`,
        cellules: [
          ...(avecStartup ? [app.startup ?? "Non attribuée"] : []),
          SOURCE[app.source.status],
          CONFORMITE[app.conformity.status],
          app.source.last_line_at ? dateEnToutesLettres(app.source.last_line_at) : "Aucune",
        ],
      }))}
    />
  );
}
