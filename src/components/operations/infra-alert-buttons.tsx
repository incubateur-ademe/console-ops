"use client";

import { type InfraAlert, MUTE_HOURS } from "@/lib/api/schemas";
import { SEVERITIES, severityLabel } from "@/lib/labels";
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

export function EditInfraAlertButton({ alert }: { alert: InfraAlert }) {
  const { settings } = alert;
  const hasThreshold = settings.threshold !== null;
  return (
    <OperationDialog
      trigger="Modifier"
      title={`Modifier ${alert.name}`}
      submit="Enregistrer"
      unavailable="Modification indisponible"
      variant="outline"
      size="sm"
      request={{
        build: (data) => {
          const text = (name: string) => String(data.get(name) ?? "");
          return {
            action: "infra_alert.update",
            startup: null,
            target: alert.name,
            params: {
              threshold: text("threshold") === "" ? null : Number(text("threshold")),
              for: text("for").trim(),
              severity: text("severity"),
              message: text("message"),
              runbook: text("runbook"),
              query: text("query"),
            },
          };
        },
        fields: (invalid) => (
          <>
            <FormField
              name="threshold"
              label="Seuil"
              type="number"
              hint={
                hasThreshold
                  ? "Changez-le ici ou dans la requête. Videz ce champ si la requête n'a plus de seuil unique."
                  : "Changez-le dans la requête."
              }
              required={false}
              disabled={!hasThreshold}
              defaultValue={settings.threshold?.toString()}
              invalid={isInvalid(invalid, "threshold")}
            />
            <FormField
              name="for"
              label="Durée avant déclenchement"
              hint="Saisissez un nombre suivi de s, m, h ou d. Exemple : 10m."
              pattern="[0-9]+[smhd]"
              defaultValue={settings.for}
              invalid={isInvalid(invalid, "for")}
            />
            <FormField
              name="severity"
              label="Gravité"
              options={SEVERITIES.map((value) => ({ value, label: severityLabel(value) }))}
              placeholder="Choisissez une gravité"
              defaultValue={SEVERITIES.find((value) => value === settings.severity)}
              invalid={isInvalid(invalid, "severity")}
            />
            <FormField
              name="message"
              label="Message"
              rows={2}
              maxLength={1024}
              defaultValue={settings.message}
              invalid={isInvalid(invalid, "message")}
            />
            <FormField
              name="runbook"
              label="Marche à suivre"
              rows={4}
              maxLength={4096}
              defaultValue={settings.runbook}
              invalid={isInvalid(invalid, "runbook")}
            />
            <FormField
              name="query"
              label="Requête"
              rows={4}
              maxLength={4096}
              defaultValue={settings.query}
              invalid={isInvalid(invalid, "query")}
            />
          </>
        ),
      }}
    />
  );
}
