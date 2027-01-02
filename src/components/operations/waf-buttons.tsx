"use client";

import { useId } from "react";
import { UPSTREAM_MAX_LENGTH, type Waf } from "@/lib/api/schemas";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

type Props = { waf: Pick<Waf, "app" | "startup" | "instances"> };

const vmOf = (data: FormData) => String(data.get("vm") ?? "");

export function SetUpstreamWafButton({ waf }: Props) {
  const { app, startup } = waf;
  return (
    <OperationDialog
      trigger="Enregistrer l'origine"
      title={`Enregistrer l'origine de ${app}`}
      submit="Enregistrer"
      variant="outline"
      unavailable="Enregistrement indisponible"
      successNote="Choisissez ensuite « Créer ou mettre à jour » pour chaque VM."
      request={{
        build: (data) => ({
          action: "waf.set_upstream",
          startup,
          target: app,
          params: { url: String(data.get("url") ?? "") },
        }),
        fields: (invalid) => (
          <FormField
            name="url"
            label="URL de l'origine"
            hint="Saisissez l'adresse donnée par la plateforme, pas le domaine public."
            type="url"
            maxLength={UPSTREAM_MAX_LENGTH}
            invalid={invalid.has("url")}
          />
        ),
      }}
    />
  );
}

export function LockWafButton({ waf }: Props) {
  const { app, startup } = waf;
  return (
    <OperationDialog
      trigger="Enregistrer le verrouillage"
      title={`Enregistrer le verrouillage de ${app}`}
      submit="Enregistrer"
      variant="outline"
      unavailable="Enregistrement indisponible"
      request={{ action: "waf.lock", startup, target: app, params: {} }}
    />
  );
}

export function CheckWafButton({ waf }: Props) {
  const { app, startup } = waf;
  return (
    <OperationDialog
      trigger="Contrôler"
      title={`Contrôler le WAF de ${app}`}
      submit="Contrôler"
      variant="outline"
      unavailable="Contrôle indisponible"
      readOnly
      request={{
        build: (data) => ({ action: "waf.check", startup, target: app, params: { vm: vmOf(data) } }),
        fields: (invalid) => <VmField waf={waf} invalid={invalid.has("vm")} />,
      }}
    />
  );
}

export function ProvisionWafButton({ waf }: Props) {
  const { app, startup } = waf;
  return (
    <OperationDialog
      trigger="Créer ou mettre à jour"
      title={`Créer ou mettre à jour le WAF de ${app}`}
      submit="Appliquer"
      variant="outline"
      unavailable="Création et mise à jour indisponibles"
      successNote="Lancez ensuite un déploiement."
      request={{
        build: (data) => ({ action: "waf.provision", startup, target: app, params: { vm: vmOf(data) } }),
        fields: (invalid) => <VmField waf={waf} invalid={invalid.has("vm")} />,
      }}
    />
  );
}

export function DeployWafButton({ waf }: Props) {
  const { app, startup } = waf;
  const id = useId();
  return (
    <OperationDialog
      trigger="Déployer"
      title={`Déployer le WAF de ${app}`}
      submit="Déployer"
      unavailable="Déploiement indisponible"
      successNote="Le déploiement est en file d'attente. Suivez-le dans Coolify."
      request={{
        build: (data) => ({
          action: "waf.deploy",
          startup,
          target: app,
          params: { vm: vmOf(data), force: data.has("force") },
        }),
        fields: (invalid) => (
          <>
            <VmField waf={waf} invalid={invalid.has("vm")} />
            <div className="flex items-center gap-2">
              <input id={id} name="force" type="checkbox" className="accent-primary size-4" />
              <label htmlFor={id}>Forcer le build</label>
            </div>
          </>
        ),
      }}
    />
  );
}

function VmField({ waf, invalid }: Props & { invalid: boolean }) {
  const vms = waf.instances.map((instance) => instance.vm);
  return (
    <FormField
      name="vm"
      label="VM"
      hint={vms.length > 1 ? "Traitez chaque VM séparément." : undefined}
      invalid={invalid}
      placeholder={vms.length > 1 ? "Choisir une VM" : undefined}
      options={vms}
    />
  );
}
