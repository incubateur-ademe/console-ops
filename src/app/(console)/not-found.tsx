import { EmptyMessage } from "@/components/messages";
import { Page } from "@/components/page";

export default function NotFoundPage() {
  return (
    <Page title="Page introuvable">
      <EmptyMessage title="Aucun résultat à cette adresse">
        Vérifiez l&apos;adresse ou ouvrez une page du menu.
      </EmptyMessage>
    </Page>
  );
}
