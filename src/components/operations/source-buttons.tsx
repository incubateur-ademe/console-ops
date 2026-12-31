"use client";

import type { App } from "@/lib/api/schemas";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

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
        }),
        fields: (invalid) => (
          <>
            <FormField name="target" label="Nom de l'app sur Scalingo" invalid={invalid.has("target")} />
            {!onlyStartup && (
              <FormField
                name="startup"
                label="Startup"
                invalid={invalid.has("startup")}
                options={ownStartups ?? undefined}
              />
            )}
          </>
        ),
      }}
    />
  );
}
