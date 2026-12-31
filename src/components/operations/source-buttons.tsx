"use client";

import type { App, ScalingoRegion } from "@/lib/api/schemas";
import { OperationDialog } from "./operation-dialog";
import { ScalingoAppFields } from "./scalingo-app-fields";

type SourceProps = { name: string; startup: string; status: App["source"]["status"] };

export function SourceButton({ name: target, startup, status }: SourceProps) {
  return status === "disconnected" ? (
    <OperationDialog
      submit="Brancher"
      trigger="Brancher"
      title={`Brancher les logs de ${target}`}
      request={{ action: "source.connect", startup, target }}
    />
  ) : (
    <OperationDialog
      trigger="Débrancher"
      title={`Débrancher les logs de ${target}`}
      submit="Débrancher"
      variant="destructive"
      closeHref="/apps"
      request={{ action: "source.disconnect", startup, target }}
    />
  );
}

/** `ownStartups` is null for secops, who can connect an app for any startup. */
export function ConnectAppButton({ ownStartups }: { ownStartups: string[] | null }) {
  const onlyStartup = ownStartups?.length === 1 ? ownStartups[0] : undefined;
  return (
    <OperationDialog
      submit="Brancher"
      trigger="Brancher une app"
      title="Brancher une app Scalingo"
      request={{
        build: (data) => ({
          action: "source.connect",
          startup: onlyStartup ?? String(data.get("startup")).trim(),
          target: String(data.get("target")).trim(),
          params: { region: data.get("region") as ScalingoRegion },
        }),
        fields: (invalid) => <ScalingoAppFields invalid={invalid} ownStartups={ownStartups} />,
      }}
    />
  );
}
