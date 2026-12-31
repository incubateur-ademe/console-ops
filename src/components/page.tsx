import Link from "next/link";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";

type Props = {
  titre: string;
  sousTitre?: string;
  parent?: { libelle: string; href: string };
  children: React.ReactNode;
};

export function Page({ titre, sousTitre, parent, children }: Props) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <header className="flex flex-col gap-1">
        {parent && (
          <Breadcrumb className="mb-2">
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink render={<Link href={parent.href} />}>{parent.libelle}</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>{titre}</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        )}
        <h1 className="text-2xl font-semibold tracking-tight break-words">{titre}</h1>
        {sousTitre && <p className="text-muted-foreground text-sm">{sousTitre}</p>}
      </header>
      {children}
    </div>
  );
}

export function Champs({ children }: { children: React.ReactNode }) {
  return <dl className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-[12rem_1fr]">{children}</dl>;
}

export function Champ({ nom, children }: { nom: string; children: React.ReactNode }) {
  return (
    <div className="grid gap-1 sm:col-span-2 sm:grid-cols-subgrid">
      <dt className="text-muted-foreground">{nom}</dt>
      <dd className="min-w-0 break-words">{children}</dd>
    </div>
  );
}
