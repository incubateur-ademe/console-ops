import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Etat } from "@/components/etat";
import { Garde } from "@/components/garde";
import { Echec, Vide } from "@/components/messages";
import { Champ, Champs, Page } from "@/components/page";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { lireLogsWaf, lireWafs } from "@/lib/api";
import type { Waf } from "@/lib/api/schemas";
import { dateEnToutesLettres, etatWaf } from "@/lib/libelles";
import { segment } from "@/lib/segment";

const PARENT = { libelle: "WAF", href: "/waf" };

export async function generateMetadata({ params }: PageProps<"/waf/[app]">): Promise<Metadata> {
  return { title: `WAF ${segment((await params).app)}` };
}

export default async function PageWaf({ params, searchParams }: PageProps<"/waf/[app]">) {
  const nom = segment((await params).app);
  const { suite } = await searchParams;
  return (
    <Garde titre={nom}>
      {() => (
        <Page titre={nom} parent={PARENT}>
          <Configuration nom={nom} />
          <section className="flex flex-col gap-4">
            <h2 className="text-lg font-semibold">Requêtes des dernières 24 heures</h2>
            <Suspense fallback={<Skeleton className="h-40 w-full" />}>
              <Requetes nom={nom} suite={typeof suite === "string" ? suite : undefined} />
            </Suspense>
          </section>
        </Page>
      )}
    </Garde>
  );
}

async function Configuration({ nom }: { nom: string }) {
  const wafs = await lireWafs();
  if (!wafs.ok) return <Echec echec={wafs} quoi="Configuration du WAF" />;
  const siens = wafs.data.items.filter((w) => w.app === nom);
  if (siens.length === 0) notFound();
  return siens.map((waf) => <Carte key={waf.stage} waf={waf} />);
}

function Carte({ waf }: { waf: Waf }) {
  const paranoia = [
    waf.paranoia_blocking !== undefined && `blocage au niveau ${waf.paranoia_blocking}`,
    waf.paranoia_detection !== undefined && `détection au niveau ${waf.paranoia_detection}`,
  ].filter(Boolean);
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Configuration, {waf.stage}</h2>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Champs>
          <Champ nom="État">
            <Etat {...etatWaf(waf)} />
          </Champ>
          <Champ nom="Domaines">{waf.hosts.join(", ") || "Aucun"}</Champ>
          {paranoia.length > 0 && <Champ nom="Règles">OWASP CRS, {paranoia.join(", ")}</Champ>}
          {waf.threshold !== undefined && <Champ nom="Seuil de blocage">{waf.threshold}</Champ>}
          <Champ nom="Exclusions">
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
          </Champ>
          <Champ nom="Version servie">
            {waf.instances.length === 0 ? "Aucune" : waf.instances.map((i) => `${i.served} sur ${i.vm}`).join(", ")}
          </Champ>
          <Champ nom="Écarts">
            {waf.gaps.length === 0 ? (
              "Aucun"
            ) : (
              <ul className="flex flex-col gap-1">
                {waf.gaps.map((g, i) => (
                  <li key={i}>{g}</li>
                ))}
              </ul>
            )}
          </Champ>
        </Champs>
      </CardContent>
    </Card>
  );
}

async function Requetes({ nom, suite }: { nom: string; suite?: string }) {
  const logs = await lireLogsWaf(nom, suite);
  if (!logs.ok) return <Echec echec={logs} quoi="Requêtes" />;
  const { items, next_cursor } = logs.data;
  const adresse = `/waf/${encodeURIComponent(nom)}`;

  return (
    <>
      {items.length === 0 ? (
        <Vide titre="Aucune requête relevée" />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                {["Date", "IP", "Requête", "Règles", "Décision"].map((c) => (
                  <TableHead key={c}>{c}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((e, i) => (
                <TableRow key={i} className="align-top">
                  <TableCell>{dateEnToutesLettres(e.timestamp)}</TableCell>
                  <TableCell>{e.client_ip}</TableCell>
                  <TableCell className="max-w-72 min-w-48 break-all whitespace-normal">
                    {e.method} {e.path}
                  </TableCell>
                  <TableCell className="min-w-64 whitespace-normal">
                    <ul className="flex flex-col gap-2">
                      {e.rules.map((r, j) => (
                        <li key={j}>
                          {r.id}, {r.message}
                          {r.field && (
                            <p className="text-muted-foreground text-xs break-all">
                              Champ {r.field}, {r.excerpt === null ? "valeur masquée" : `valeur ${r.excerpt}`}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  </TableCell>
                  <TableCell>
                    <Etat
                      {...(e.blocked
                        ? { libelle: `Bloquée, ${e.status}`, ton: "erreur" }
                        : { libelle: `Laissée passer, ${e.status}`, ton: "neutre" })}
                    />
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
      <nav aria-label="Pages de requêtes" className="flex gap-2">
        {suite && (
          <Link href={adresse} className={buttonVariants({ variant: "outline" })}>
            Revenir aux plus récentes
          </Link>
        )}
        {next_cursor && (
          <Link
            href={`${adresse}?suite=${encodeURIComponent(next_cursor)}`}
            className={buttonVariants({ variant: "outline" })}
          >
            Afficher les plus anciennes
          </Link>
        )}
      </nav>
    </>
  );
}
