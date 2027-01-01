import type { Metadata } from "next";
import Link from "next/link";
import { EmptyMessage } from "@/components/messages";
import { Page } from "@/components/page";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = { title: "Page introuvable" };

export default function UnknownAddressPage() {
  return (
    <main>
      <Page title="Page introuvable">
        <EmptyMessage title="Aucun résultat à cette adresse">
          Vérifiez l&apos;adresse ou revenez à l&apos;accueil.
        </EmptyMessage>
        <Link href="/" className={buttonVariants({ variant: "outline", className: "self-start" })}>
          Ouvrir l&apos;accueil
        </Link>
      </Page>
    </main>
  );
}
