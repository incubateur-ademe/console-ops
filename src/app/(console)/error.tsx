"use client";

import { Page } from "@/components/page";
import { Vide } from "@/components/messages";
import { Button } from "@/components/ui/button";

export default function Erreur({ reset }: { error: Error; reset: () => void }) {
  return (
    <Page titre="Erreur inattendue">
      <Vide titre="La page ne s'est pas affichée">Réessayez, puis prévenez secops si l&apos;erreur revient.</Vide>
      <Button className="self-start" onClick={reset}>
        Réessayer
      </Button>
    </Page>
  );
}
