import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Etat } from "@/components/etat";
import { Garde } from "@/components/garde";
import { Echec } from "@/components/messages";
import { Champ, Champs, Page } from "@/components/page";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { lireApps } from "@/lib/api";
import { CONFORMITE, dateEnToutesLettres, PLATEFORME, SOURCE } from "@/lib/libelles";
import { segment } from "@/lib/segment";

const PARENT = { libelle: "Apps", href: "/apps" };

export async function generateMetadata({ params }: PageProps<"/apps/[nom]">): Promise<Metadata> {
  return { title: segment((await params).nom) };
}

export default async function PageApp({ params }: PageProps<"/apps/[nom]">) {
  const nom = segment((await params).nom);
  return <Garde titre={nom}>{() => <Fiche nom={nom} />}</Garde>;
}

async function Fiche({ nom }: { nom: string }) {
  const apps = await lireApps();
  if (!apps.ok) {
    return (
      <Page titre={nom} parent={PARENT}>
        <Echec echec={apps} quoi="Détail de l'app" />
      </Page>
    );
  }
  const app = apps.data.items.find((a) => a.name === nom);
  if (!app) notFound();

  return (
    <Page
      titre={app.name}
      parent={PARENT}
      sousTitre={[
        PLATEFORME[app.platform],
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
        </CardHeader>
        <CardContent>
          <Champs>
            <Champ nom="État">
              <Etat {...SOURCE[app.source.status]} />
            </Champ>
            <Champ nom="Dernière ligne reçue">
              {app.source.last_line_at ? dateEnToutesLettres(app.source.last_line_at) : "Aucune"}
            </Champ>
            {app.grafana_url && (
              <Champ nom="Logs">
                <a href={app.grafana_url} className="underline underline-offset-4">
                  Ouvrir dans Grafana
                </a>
              </Champ>
            )}
          </Champs>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <CardTitle>
            <h2>Logs applicatifs</h2>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Champs>
            <Champ nom="État">
              <Etat {...CONFORMITE[app.conformity.status]} />
            </Champ>
            {app.conformity.checked_at && (
              <Champ nom="Dernier contrôle">{dateEnToutesLettres(app.conformity.checked_at)}</Champ>
            )}
            {app.conformity.problems.length > 0 && (
              <Champ nom="À corriger">
                <ul className="flex flex-col gap-1">
                  {app.conformity.problems.map((p) => (
                    <li key={`${p.field}/${p.message}`}>
                      {p.field && <code className="bg-muted mr-2 rounded px-1 py-0.5">{p.field}</code>}
                      {p.message}
                    </li>
                  ))}
                </ul>
              </Champ>
            )}
          </Champs>
        </CardContent>
      </Card>
    </Page>
  );
}
