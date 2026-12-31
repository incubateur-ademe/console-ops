import { Vide } from "@/components/messages";
import { Page } from "@/components/page";

export default function Introuvable() {
  return (
    <Page titre="Page introuvable">
      <Vide titre="Aucun résultat à cette adresse">Vérifiez l&apos;adresse ou ouvrez une page du menu.</Vide>
    </Page>
  );
}
