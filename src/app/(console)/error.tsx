"use client";

import { EmptyMessage } from "@/components/messages";
import { Page } from "@/components/page";
import { Button } from "@/components/ui/button";

export default function ErrorPage() {
  return (
    <Page title="Erreur inattendue">
      <EmptyMessage title="La page ne s'est pas affichée">
        Réessayez. Si l&apos;erreur revient, attendez une minute et réessayez, puis prévenez secops.
      </EmptyMessage>
      {/* After a deployment, only a reload is sure to replace missing scripts. reset() keeps failing. */}
      <Button className="self-start" onClick={() => window.location.reload()}>
        Réessayer
      </Button>
    </Page>
  );
}
