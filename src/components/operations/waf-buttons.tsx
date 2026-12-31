"use client";

import { useId } from "react";
import { VM_MAX_LENGTH, type Waf } from "@/lib/api/schemas";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

type Props = { waf: Pick<Waf, "app" | "startup" | "instances">; vms: string[] };

const vmOf = (data: FormData) => String(data.get("vm") ?? "").trim();

export function ProvisionWafButton({ waf, vms }: Props) {
  const { app, startup, instances } = waf;
  const isNew = instances.length === 0;
  return (
    <OperationDialog
      trigger={isNew ? "Créer" : "Mettre à jour"}
      title={isNew ? `Créer le WAF de ${app}` : `Mettre à jour le WAF de ${app}`}
      submit={isNew ? "Créer" : "Mettre à jour"}
      variant="outline"
      unavailable={isNew ? "Création indisponible" : "Mise à jour indisponible"}
      successNote="Lancez ensuite un déploiement."
      request={{
        build: (data) => ({ action: "waf.provision", startup, target: app, params: { vm: vmOf(data) } }),
        fields: (invalid) => <VmField waf={waf} vms={vms} invalid={invalid.has("vm")} />,
      }}
    />
  );
}

export function DeployWafButton({ waf, vms }: Props) {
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
            <VmField waf={waf} vms={vms} invalid={invalid.has("vm")} />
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

function VmField({ waf, vms, invalid }: Props & { invalid: boolean }) {
  return (
    <FormField
      name="vm"
      label="VM"
      hint={waf.instances.length > 1 ? "Traitez chaque VM séparément." : undefined}
      invalid={invalid}
      maxLength={VM_MAX_LENGTH}
      defaultValue={waf.instances[0]?.vm ?? (vms.length === 1 ? vms[0] : undefined)}
      suggestions={vms}
    />
  );
}
