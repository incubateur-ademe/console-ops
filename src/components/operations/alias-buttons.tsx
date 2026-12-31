"use client";

import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

export function SetAliasButton({ name, startups }: { name: string; startups: string[] }) {
  const isAttributed = startups.length > 0;
  return (
    <OperationDialog
      trigger={isAttributed ? "Modifier" : "Rattacher"}
      title={isAttributed ? `Modifier l'alias ${name}` : `Rattacher ${name}`}
      submit="Enregistrer"
      variant="outline"
      size="sm"
      request={{
        build: (data) => ({
          action: "alias.set",
          startup: null,
          target: name,
          params: {
            startups: String(data.get("startups"))
              .split(",")
              .map((startup) => startup.trim())
              .filter(Boolean),
          },
        }),
        fields: (invalid) => (
          <FormField
            name="startups"
            label="Startups"
            hint="Séparez plusieurs startups par une virgule."
            defaultValue={startups.join(", ")}
            maxLength={1000}
            invalid={invalid.has("params.startups")}
          />
        ),
      }}
    />
  );
}

export function DeleteAliasButton({ name }: { name: string }) {
  return (
    <OperationDialog
      trigger="Supprimer l'alias"
      title={`Supprimer l'alias ${name}`}
      submit="Supprimer l'alias"
      variant="destructive"
      size="sm"
      request={{ action: "alias.delete", startup: null, target: name }}
    />
  );
}
