"use client";

import { useId, useRef, useState } from "react";
import {
  Combobox,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
} from "@/components/ui/combobox";
import type { ApiResult } from "@/lib/api/client";
import { SCALINGO_REGIONS, type ScalingoApp, type ScalingoRegion } from "@/lib/api/schemas";
import { regionLabel } from "@/lib/labels";
import { listScalingoApps } from "./actions";
import { FormField } from "./form-field";
import { settle } from "./settle";

const REGION_OPTIONS = SCALINGO_REGIONS.map((region) => ({ value: region, label: regionLabel(region) }));

type Props = {
  invalid: Set<string>;
  /** Null for secops, who can type any startup. */
  ownStartups: string[] | null;
};

export function ScalingoAppFields({ invalid, ownStartups }: Props) {
  const [region, setRegion] = useState<ScalingoRegion | null>(null);
  const [apps, setApps] = useState<ApiResult<ScalingoApp[]> | null>(null);
  const [app, setApp] = useState<ScalingoApp | null>(null);
  const latestRegion = useRef<ScalingoRegion | null>(null);

  const chooseRegion = async (next: ScalingoRegion) => {
    latestRegion.current = next;
    setRegion(next);
    setApps(null);
    setApp(null);
    const result = await settle(listScalingoApps(next));
    if (latestRegion.current === next) setApps(result);
  };

  const appStartups = app?.startups ?? [];
  const startupOptions = appStartups.length > 1 ? appStartups : (ownStartups ?? undefined);

  return (
    <>
      <FormField
        name="region"
        label="Région Scalingo"
        placeholder="Choisir une région"
        invalid={invalid.has("region")}
        options={REGION_OPTIONS}
        onValueChange={(value) => chooseRegion(value as ScalingoRegion)}
      />
      {apps && !apps.ok ? (
        <FormField
          key={region}
          name="target"
          label="Nom de l'app"
          hint="Liste des apps indisponible. Saisissez le nom exact."
          invalid={invalid.has("target")}
        />
      ) : (
        <AppCombobox
          key={region}
          apps={apps?.data ?? []}
          app={app}
          onAppChange={setApp}
          status={!region ? "no-region" : apps ? "ready" : "loading"}
          invalid={invalid.has("target")}
        />
      )}
      {ownStartups?.length !== 1 && (
        <FormField
          key={app?.name}
          name="startup"
          label="Startup"
          defaultValue={appStartups.length === 1 ? appStartups[0] : undefined}
          placeholder={startupOptions && "Choisir une startup"}
          invalid={invalid.has("startup")}
          options={startupOptions}
        />
      )}
    </>
  );
}

type AppComboboxProps = {
  apps: ScalingoApp[];
  app: ScalingoApp | null;
  onAppChange: (app: ScalingoApp | null) => void;
  status: "no-region" | "loading" | "ready";
  invalid: boolean;
};

function AppCombobox({ apps, app, onAppChange, status, invalid }: AppComboboxProps) {
  const id = useId();
  const isEmpty = status === "ready" && apps.length === 0;
  const placeholder = {
    "no-region": "Choisir d'abord une région",
    loading: "Chargement des apps",
    ready: isEmpty ? "Aucune app" : "Rechercher une app",
  }[status];
  const emptyMessage = isEmpty || status === "loading" ? placeholder : "Aucune app ne correspond";

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="font-medium">
        App
      </label>
      <Combobox
        items={apps}
        value={app}
        onValueChange={onAppChange}
        itemToStringLabel={(item: ScalingoApp) => item.name}
        itemToStringValue={(item: ScalingoApp) => item.name}
        name="target"
        required
        autoHighlight
        disabled={status === "no-region"}
      >
        <ComboboxInput
          id={id}
          placeholder={placeholder}
          aria-invalid={invalid || undefined}
          aria-describedby={isEmpty ? `${id}-hint` : undefined}
          autoCapitalize="none"
          spellCheck={false}
        />
        <ComboboxContent>
          <ComboboxEmpty>{emptyMessage}</ComboboxEmpty>
          <ComboboxList>
            {(item: ScalingoApp) => (
              <ComboboxItem key={item.name} value={item} disabled={item.connected}>
                {item.name}
                {item.connected && <span className="text-xs"> (déjà branchée)</span>}
              </ComboboxItem>
            )}
          </ComboboxList>
        </ComboboxContent>
      </Combobox>
      {isEmpty && (
        <p id={`${id}-hint`} className="text-muted-foreground text-xs">
          Aucune app dans cette région. Choisissez l'autre région ou contactez secops.
        </p>
      )}
    </div>
  );
}
