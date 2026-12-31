import type { Metadata } from "next";
import { Guard } from "@/components/guard";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import { DeleteAliasButton, SetAliasButton } from "@/components/operations/alias-buttons";
import { Page } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { getNames } from "@/lib/api";
import type { Name } from "@/lib/api/schemas";
import { matchStatus, nameSourceLabel } from "@/lib/labels";

export const metadata: Metadata = { title: "Attribution" };

export default function AttributionPage() {
  return <Guard title="Attribution">{() => <Names />}</Guard>;
}

async function Names() {
  const names = await getNames();
  if (!names.ok) {
    return (
      <Page title="Attribution">
        <FailureMessage failure={names} subject="Attribution" />
      </Page>
    );
  }
  const { items } = names.data;
  return (
    <Page
      title="Attribution"
      subtitle="Liste partielle : seuls les projets suivis dans les logs et ceux de la table des alias apparaissent."
    >
      <Section
        title="Projets sans startup"
        empty="Aucun projet sans startup dans cette liste"
        names={items.filter((name) => name.startups.length === 0)}
      />
      <Section
        title="Projets attribués"
        empty="Aucun projet attribué"
        names={items.filter((name) => name.startups.length > 0)}
        showStartups
      />
    </Page>
  );
}

type SectionProps = { title: string; empty: string; names: Name[]; showStartups?: boolean };

function Section({ title, empty, names, showStartups = false }: SectionProps) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-lg font-semibold">{title}</h2>
      {names.length === 0 ? (
        <EmptyMessage title={empty} />
      ) : (
        <ResponsiveTable
          columns={["Projet", ...(showStartups ? ["Startup"] : []), "Correspondance", "Sources", "Actions"]}
        >
          {names.map((name) => (
            <ResponsiveRow key={name.name}>
              <ResponsiveCell className="font-medium wrap-anywhere">{name.name}</ResponsiveCell>
              {showStartups && (
                <ResponsiveCell label="Startup" className="whitespace-normal max-md:wrap-anywhere">
                  {name.startups.join(", ")}
                </ResponsiveCell>
              )}
              <ResponsiveCell label="Correspondance">
                <StatusBadge {...matchStatus(name)} />
              </ResponsiveCell>
              <ResponsiveCell label="Sources">
                {name.sources.map(nameSourceLabel).join(", ") || "Aucune"}
              </ResponsiveCell>
              <ResponsiveCell label="Actions">
                <NameActions name={name} />
              </ResponsiveCell>
            </ResponsiveRow>
          ))}
        </ResponsiveTable>
      )}
    </section>
  );
}

function NameActions({ name: { name, startups, match } }: { name: Name }) {
  const isAlias = match === "alias";
  if (startups.length > 0 && !isAlias) return "Aucune";
  return (
    <div className="flex flex-wrap gap-2">
      <SetAliasButton name={name} startups={startups} />
      {isAlias && <DeleteAliasButton name={name} />}
    </div>
  );
}
