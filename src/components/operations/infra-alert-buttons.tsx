"use client";

import { MUTE_HOURS } from "@/lib/api/schemas";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

const HOUR_OPTIONS = MUTE_HOURS.map((hours) => ({
  value: String(hours),
  label: hours === 1 ? "1 heure" : `${hours} heures`,
}));

const isInvalid = (invalid: Set<string>, name: string) => invalid.has(name) || invalid.has(`params.${name}`);

export function MuteInfraAlertButton({ name }: { name: string }) {
  return (
    <OperationDialog
      trigger="Couper"
      title={`Couper ${name}`}
      submit="Couper"
      unavailable="Coupure indisponible"
      variant="outline"
      size="sm"
      request={{
        build: (data) => ({
          action: "infra_alert.mute",
          startup: null,
          target: name,
          params: { hours: Number(data.get("hours")) as (typeof MUTE_HOURS)[number] },
        }),
        fields: (invalid) => (
          <FormField name="hours" label="Durée" options={HOUR_OPTIONS} invalid={isInvalid(invalid, "hours")} />
        ),
      }}
    />
  );
}

export function UnmuteInfraAlertButton({ name }: { name: string }) {
  return (
    <OperationDialog
      trigger="Réactiver"
      title={`Réactiver ${name}`}
      submit="Réactiver"
      unavailable="Réactivation indisponible"
      variant="outline"
      size="sm"
      request={{ action: "infra_alert.unmute", startup: null, target: name }}
    />
  );
}
