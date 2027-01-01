"use client";

import { useState } from "react";
import { RECIPIENT_TYPES, type Recipient, type RecipientType } from "@/lib/api/schemas";
import { RECIPIENT_TYPE } from "@/lib/labels";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

const TYPE_OPTIONS = RECIPIENT_TYPES.map((value) => ({ value, label: RECIPIENT_TYPE[value] }));
const ADDRESS_HINT: Record<RecipientType, string> = {
  teams: "Collez l'URL du workflow créé dans le canal Teams.",
  mail: "Saisissez une seule adresse.",
  webhook: "Saisissez une URL publique en https.",
};

const isInvalid = (invalid: Set<string>, name: string) => invalid.has(name) || invalid.has(`params.${name}`);
const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

export function AddRecipientButton({ startups }: { startups: string[] }) {
  return (
    <OperationDialog
      trigger="Ajouter un destinataire"
      title="Ajouter un destinataire"
      submit="Ajouter"
      unavailable="Ajout indisponible"
      request={{
        build: (data) => ({
          action: "recipient.create",
          startup: text(data, "startup") || (startups[0] ?? ""),
          target: text(data, "target"),
          params: { type: data.get("type") as RecipientType, address: text(data, "address") },
        }),
        fields: (invalid) => <RecipientFields startups={startups} invalid={invalid} />,
      }}
    />
  );
}

export function ReplaceAddressButton({ recipient }: { recipient: Recipient }) {
  const { name, startup, address_set } = recipient;
  const type = RECIPIENT_TYPES.find((value) => value === recipient.type);
  if (!type) return null;
  const label = address_set ? "Changer l'adresse" : "Ressaisir l'adresse";
  return (
    <OperationDialog
      trigger={label}
      title={`${label} de ${name}`}
      submit="Enregistrer"
      unavailable="Changement indisponible"
      variant="outline"
      size="sm"
      request={{
        build: (data) => ({
          action: "recipient.create",
          startup,
          target: name,
          params: { type, address: text(data, "address") },
        }),
        fields: (invalid) => <AddressField type={type} invalid={invalid} />,
      }}
    />
  );
}

export function DeleteRecipientButton({ name, startup }: Pick<Recipient, "name" | "startup">) {
  return (
    <OperationDialog
      trigger="Supprimer"
      title={`Supprimer ${name}`}
      submit="Supprimer"
      unavailable="Suppression indisponible"
      variant="destructive"
      size="sm"
      request={{ action: "recipient.delete", startup, target: name }}
    />
  );
}

function RecipientFields({ startups, invalid }: { startups: string[]; invalid: Set<string> }) {
  const [type, setType] = useState<RecipientType>();
  return (
    <>
      {startups.length > 1 && (
        <FormField
          name="startup"
          label="Startup"
          placeholder="Choisir une startup"
          options={startups}
          invalid={isInvalid(invalid, "startup")}
        />
      )}
      <FormField name="target" label="Nom" maxLength={64} invalid={isInvalid(invalid, "target")} />
      <FormField
        name="type"
        label="Type"
        placeholder="Choisir un type"
        options={TYPE_OPTIONS}
        onValueChange={(value) => setType(RECIPIENT_TYPES.find((candidate) => candidate === value))}
        invalid={isInvalid(invalid, "type")}
      />
      {type && <AddressField key={type} type={type} invalid={invalid} />}
    </>
  );
}

function AddressField({ type, invalid }: { type: RecipientType; invalid: Set<string> }) {
  return (
    <FormField
      name="address"
      label={type === "mail" ? "Adresse mail" : "URL"}
      type={type === "mail" ? "email" : "url"}
      pattern={type === "mail" ? undefined : "https://.+"}
      maxLength={2048}
      hint={ADDRESS_HINT[type]}
      invalid={isInvalid(invalid, "address")}
    />
  );
}
