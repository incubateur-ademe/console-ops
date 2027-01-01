"use client";

import { useState } from "react";
import { ALERT_TEMPLATES, type Alert, type AlertTemplate, type Recipient } from "@/lib/api/schemas";
import { ALERT_TEMPLATE, recipientTypeLabel } from "@/lib/labels";
import { CheckboxesField, FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

export type AlertApp = { name: string; startup: string };
type Choices = { apps: AlertApp[]; recipients: Recipient[] };

const TEMPLATE_OPTIONS = ALERT_TEMPLATES.map((value) => ({ value, label: ALERT_TEMPLATE[value] }));
const THRESHOLD: Record<
  Exclude<AlertTemplate, "no_logs">,
  { label: string; hint: string; defaultValue: string; min: number; max?: number; step?: number }
> = {
  http_5xx_rate: {
    label: "Taux maximal (%)",
    hint: "L'alerte attend au moins 10 requêtes sur la période.",
    defaultValue: "5",
    min: 0,
    max: 99.99,
  },
  latency: {
    label: "Temps maximal (ms)",
    hint: "Comparé au temps que 95 % des requêtes ne dépassent pas.",
    defaultValue: "1000",
    min: 1,
  },
  app_errors: {
    label: "Nombre d'erreurs",
    hint: "L'alerte se déclenche à partir de ce nombre.",
    defaultValue: "10",
    min: 1,
    step: 1,
  },
  log_text: {
    label: "Nombre de lignes",
    hint: "L'alerte se déclenche à partir de ce nombre.",
    defaultValue: "1",
    min: 1,
    step: 1,
  },
};

const isInvalid = (invalid: Set<string>, name: string) => invalid.has(name) || invalid.has(`params.${name}`);
const appKey = ({ name, startup }: AlertApp) => `${startup}/${name}`;

function splitAppKey(data: FormData): { startup: string; app: string } {
  const key = String(data.get("app") ?? "");
  const separator = key.indexOf("/");
  return { startup: key.slice(0, separator), app: key.slice(separator + 1) };
}

function settingsOf(data: FormData) {
  const template = data.get("template") as AlertTemplate;
  return {
    app: splitAppKey(data).app,
    template,
    threshold: template === "no_logs" ? null : Number(data.get("threshold")),
    ...(template === "log_text" && { text: String(data.get("text") ?? "") }),
    for_minutes: Number(data.get("for_minutes")),
    recipients: data.getAll("recipients").map(String),
  };
}

export function CreateAlertButton(choices: Choices) {
  return (
    <OperationDialog
      trigger="Créer une alerte"
      title="Créer une alerte"
      submit="Créer"
      unavailable="Création indisponible"
      request={{
        build: (data) => ({
          action: "alert.create",
          startup: splitAppKey(data).startup,
          target: String(data.get("target") ?? "").trim(),
          params: settingsOf(data),
        }),
        fields: (invalid) => (
          <>
            <FormField name="target" label="Nom" maxLength={64} invalid={isInvalid(invalid, "target")} />
            <AlertFields {...choices} invalid={invalid} />
          </>
        ),
      }}
    />
  );
}

export function EditAlertButton({ alert, apps, recipients }: Choices & { alert: Alert }) {
  const { name, startup, settings } = alert;
  const ownApps = apps.filter((app) => app.startup === startup);
  const current = { name: settings.app, startup };
  return (
    <OperationDialog
      trigger="Modifier"
      title={`Modifier ${name}`}
      submit="Enregistrer"
      unavailable="Modification indisponible"
      variant="outline"
      size="sm"
      request={{
        build: (data) => ({ action: "alert.update", startup, target: name, params: settingsOf(data) }),
        fields: (invalid) => (
          <AlertFields
            alert={alert}
            apps={ownApps.some((app) => app.name === current.name) ? ownApps : [current, ...ownApps]}
            recipients={recipients}
            invalid={invalid}
          />
        ),
      }}
    />
  );
}

export function TestAlertButton({ name, startup }: AlertApp) {
  return (
    <OperationDialog
      trigger="Tester"
      title={`Tester ${name}`}
      submit="Envoyer l'essai"
      unavailable="Essai indisponible"
      successNote="Vérifiez la réception chez chaque destinataire."
      variant="outline"
      size="sm"
      request={{ action: "alert.test", startup, target: name }}
    />
  );
}

export function ToggleAlertButton({ name, startup, enabled }: AlertApp & { enabled: boolean }) {
  const label = enabled ? "Couper" : "Réactiver";
  return (
    <OperationDialog
      trigger={label}
      title={`${label} ${name}`}
      submit={label}
      unavailable={enabled ? "Coupure indisponible" : "Réactivation indisponible"}
      variant="outline"
      size="sm"
      request={{ action: enabled ? "alert.disable" : "alert.enable", startup, target: name }}
    />
  );
}

export function DeleteAlertButton({ name, startup }: AlertApp) {
  return (
    <OperationDialog
      trigger="Supprimer"
      title={`Supprimer ${name}`}
      submit="Supprimer"
      unavailable="Suppression indisponible"
      variant="destructive"
      size="sm"
      request={{ action: "alert.delete", startup, target: name }}
    />
  );
}

function AlertFields({ alert, apps, recipients, invalid }: Choices & { alert?: Alert; invalid: Set<string> }) {
  const only = apps.length === 1 ? apps[0] : undefined;
  const initialApp = alert ? { name: alert.settings.app, startup: alert.startup } : only;
  const [app, setApp] = useState(initialApp ? appKey(initialApp) : "");
  const [template, setTemplate] = useState(ALERT_TEMPLATES.find((value) => value === alert?.settings.template));
  const startup = apps.find((candidate) => appKey(candidate) === app)?.startup;
  const showStartup = new Set(apps.map((candidate) => candidate.startup)).size > 1;
  const saved = alert?.settings.template === template ? alert?.settings : undefined;
  const threshold = template && template !== "no_logs" ? THRESHOLD[template] : undefined;
  return (
    <>
      <FormField
        name="app"
        label="App"
        placeholder="Choisir une app"
        options={apps.map((candidate) => ({
          value: appKey(candidate),
          label: showStartup ? `${candidate.name} (${candidate.startup})` : candidate.name,
        }))}
        defaultValue={app}
        onValueChange={setApp}
        invalid={isInvalid(invalid, "app")}
      />
      <FormField
        name="template"
        label="Modèle"
        placeholder="Choisir un modèle"
        options={TEMPLATE_OPTIONS}
        defaultValue={template}
        onValueChange={(value) => setTemplate(ALERT_TEMPLATES.find((candidate) => candidate === value))}
        invalid={isInvalid(invalid, "template")}
      />
      {template === "log_text" && (
        <FormField
          name="text"
          label="Texte recherché"
          maxLength={256}
          defaultValue={saved?.text}
          invalid={isInvalid(invalid, "text")}
        />
      )}
      {threshold && (
        <FormField
          key={`${template} threshold`}
          name="threshold"
          type="number"
          {...threshold}
          defaultValue={saved?.threshold?.toString() ?? threshold.defaultValue}
          invalid={isInvalid(invalid, "threshold")}
        />
      )}
      {template && (
        <FormField
          key={`${template} period`}
          name="for_minutes"
          type="number"
          label="Période (minutes)"
          hint="Saisissez un nombre de 1 à 1440."
          min={1}
          max={1440}
          step={1}
          defaultValue={saved?.for_minutes.toString() ?? (template === "no_logs" ? "60" : "10")}
          invalid={isInvalid(invalid, "for_minutes")}
        />
      )}
      {startup && <RecipientsField key={startup} startup={startup} recipients={recipients} alert={alert} />}
    </>
  );
}

type RecipientsFieldProps = { startup: string; recipients: Recipient[]; alert?: Alert };

function RecipientsField({ startup, recipients, alert }: RecipientsFieldProps) {
  const own = recipients.filter((recipient) => recipient.startup === startup);
  const selected = alert?.settings.recipients;
  const missing = (selected ?? []).filter((name) => !own.some((recipient) => recipient.name === name));
  const options = [
    ...own.map(({ name, type, address_set }) => ({
      value: name,
      label: `${name} (${address_set ? recipientTypeLabel(type) : "adresse à ressaisir"})`,
      checked: selected ? selected.includes(name) : true,
    })),
    ...missing.map((name) => ({ value: name, label: `${name} (introuvable)`, checked: true })),
  ];
  return (
    <CheckboxesField
      name="recipients"
      label="Destinataires"
      hint={
        options.length === 0
          ? "Aucun destinataire pour cette startup. L'alerte sera visible dans la console seulement."
          : "Sans destinataire, l'alerte est visible dans la console seulement."
      }
      options={options}
    />
  );
}
