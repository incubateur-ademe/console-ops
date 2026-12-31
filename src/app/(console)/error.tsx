"use client";

import { EmptyMessage } from "@/components/messages";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";

export default function ErrorPage({ reset }: { error: Error; reset: () => void }) {
  return (
    <Page title="Erreur inattendue">
      <EmptyMessage title="La page ne s'est pas affichée">
        Réessayez, puis prévenez secops si l&apos;erreur revient.
      </EmptyMessage>
      <Button className="self-start" onClick={reset}>
        Réessayer
      </Button>
    </Page>
  );
}
