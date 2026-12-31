"use client";

import { useState } from "react";
import { type Platform, type PlatformParams, SCALEWAY_REGIONS, type ScalewayRegion } from "@/lib/api/schemas";
import { PLATFORM, regionLabel } from "@/lib/labels";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";
import { PlatformCredential } from "./platform-credential";

const PLATFORM_OPTIONS = (["coolify", "scaleway"] as const).map((value) => ({ value, label: PLATFORM[value] }));
const REGION_OPTIONS = SCALEWAY_REGIONS.map((value) => ({ value, label: regionLabel(value) }));

const text = (data: FormData, name: string) => String(data.get(name) ?? "").trim();

export function ConnectPlatformButton() {
  const [params, setParams] = useState<PlatformParams>({ platform: "coolify" });
  return (
    <OperationDialog
      trigger="Brancher une plateforme"
      title="Brancher une plateforme"
      submit="Brancher"
      unavailable="Branchement indisponible"
      outcome={(operationId) => <PlatformCredential operationId={operationId} params={params} />}
      request={{
        build: (data) => {
          const next: PlatformParams =
            data.get("platform") === "scaleway"
              ? { platform: "scaleway", region: data.get("region") as ScalewayRegion }
              : { platform: "coolify" };
          setParams(next);
          return {
            action: "platform.connect",
            startup: text(data, "startup"),
            target: text(data, "target"),
            params: next,
          };
        },
        fields: (invalid) => <PlatformFields invalid={invalid} />,
      }}
    />
  );
}

export function DisconnectPlatformButton({ platform }: { platform: Platform }) {
  const { startup, target } = platform;
  const params: PlatformParams =
    platform.platform === "scaleway" ? { platform: "scaleway", region: platform.region } : { platform: "coolify" };
  return (
    <OperationDialog
      trigger="Débrancher"
      title={`Débrancher ${target}`}
      submit="Débrancher"
      unavailable="Débranchement indisponible"
      variant="destructive"
      size="sm"
      request={{ action: "platform.disconnect", startup, target, params }}
    />
  );
}

function PlatformFields({ invalid }: { invalid: Set<string> }) {
  const [platform, setPlatform] = useState("");
  return (
    <>
      <FormField
        name="platform"
        label="Plateforme"
        placeholder="Choisir une plateforme"
        invalid={invalid.has("platform")}
        options={PLATFORM_OPTIONS}
        onValueChange={setPlatform}
      />
      {platform === "scaleway" && (
        <FormField
          name="region"
          label="Région Scaleway"
          hint="Branchez chaque région du projet séparément."
          placeholder="Choisir une région"
          invalid={invalid.has("region")}
          options={REGION_OPTIONS}
        />
      )}
      {platform && (
        <>
          <FormField
            key={platform}
            name="target"
            label={platform === "scaleway" ? "Projet Scaleway" : "Hôte Coolify"}
            hint="Saisissez le nom exact."
            invalid={invalid.has("target")}
          />
          <FormField name="startup" label="Startup" invalid={invalid.has("startup")} />
        </>
      )}
    </>
  );
}
