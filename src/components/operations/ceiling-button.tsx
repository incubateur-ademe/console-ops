"use client";

import { rateLabel } from "@/lib/labels";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

const TEXT = {
  "ceiling.set": { trigger: "Changer le palier", label: "Palier" },
  "ceiling.set_max": { trigger: "Changer le maximum", label: "Palier maximal" },
};

type Props = { action: keyof typeof TEXT; startup: string; tiers: number[] };

export function SetCeilingButton({ action, startup, tiers }: Props) {
  const { trigger, label } = TEXT[action];
  return (
    <OperationDialog
      trigger={trigger}
      title={`${trigger} de ${startup}`}
      submit="Enregistrer"
      unavailable="Changement indisponible"
      variant="outline"
      size="sm"
      request={{
        build: (data) => ({ action, startup, target: startup, params: { tier: Number(data.get("tier")) } }),
        fields: (invalid) => (
          <FormField
            name="tier"
            label={label}
            placeholder="Choisir un palier"
            options={tiers.map((tier) => ({ value: String(tier), label: rateLabel(tier) }))}
            invalid={invalid.has("tier") || invalid.has("params.tier")}
          />
        ),
      }}
    />
  );
}
