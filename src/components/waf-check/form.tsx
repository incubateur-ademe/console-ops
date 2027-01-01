"use client";

import { useId, useRef, useState } from "react";
import { FormField } from "@/components/operations/form-field";
import { PrepareFailure, Spinner } from "@/components/operations/operation-dialog";
import { settle } from "@/components/operations/settle";
import { Button } from "@/components/ui/button";
import type { ApiResult } from "@/lib/api/client";
import type { WafAppCheck, WafAppRequest } from "@/lib/api/schemas";
import { submitWafApp } from "./actions";
import { CheckOutput, CheckVerdict } from "./result";

const NO_EDGE = "none";

const readRequest = (data: FormData): WafAppRequest => {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  const list = (name: string) =>
    text(name)
      .split(/[\s,]+/)
      .filter(Boolean);
  const canonical = text("canonical");
  const edge = text("edge");
  const edgeZones = list("edge_zones");
  return {
    app: text("app"),
    stage: text("stage") as WafAppRequest["stage"],
    platform: text("platform"),
    repo: text("repo"),
    branch: text("branch"),
    hosts: list("hosts"),
    ...(canonical && { canonical }),
    ...(edge !== NO_EDGE && { edge: edge as WafAppRequest["edge"] }),
    ...(edgeZones.length > 0 && { edge_zones: edgeZones }),
    ...(text("host_header") === "upstream" && { host_header: "upstream" }),
  };
};

export function WafCheckForm() {
  const id = useId();
  const attempt = useRef(0);
  const [edge, setEdge] = useState("");
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ApiResult<WafAppCheck>>();
  const invalid = new Set(result?.ok === false ? result.fields?.map((field) => field.name) : []);

  const check = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const current = ++attempt.current;
    setPending(true);
    setResult(undefined);
    const next = await settle(submitWafApp(readRequest(new FormData(event.currentTarget))));
    // An edit made meanwhile makes this answer obsolete.
    if (current === attempt.current) setResult(next);
    setPending(false);
  };

  const edit = () => {
    attempt.current++;
    setResult(undefined);
  };

  return (
    <>
      <form method="post" onSubmit={check} onChange={edit} className="flex max-w-xl flex-col gap-4 text-sm">
        <FormField
          name="app"
          label="Nom de l'app"
          hint="Utilisez des minuscules, des chiffres et des tirets."
          maxLength={63}
          invalid={invalid.has("app")}
        />
        <FormField
          name="stage"
          label="Environnement"
          placeholder="Choisir un environnement"
          options={[
            { value: "preprod", label: "Préproduction" },
            { value: "prod", label: "Production" },
          ]}
          invalid={invalid.has("stage")}
        />
        <FormField
          name="platform"
          label="Plateforme"
          hint="Exemple : scalingo"
          maxLength={64}
          invalid={invalid.has("platform")}
        />
        <FormField name="repo" label="Dépôt GitHub" maxLength={256} invalid={invalid.has("repo")} />
        <FormField name="branch" label="Branche" maxLength={256} invalid={invalid.has("branch")} />
        <div className="flex flex-col gap-1.5">
          <label htmlFor={id} className="font-medium">
            Domaines
          </label>
          <textarea
            id={id}
            name="hosts"
            required
            rows={3}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby={`${id}-hint`}
            aria-invalid={invalid.has("hosts") || undefined}
            className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 aria-invalid:border-destructive w-full rounded-lg border bg-transparent px-2.5 py-2 text-base outline-none focus-visible:ring-3 md:text-sm"
          />
          <p id={`${id}-hint`} className="text-muted-foreground text-xs">
            Saisissez un domaine par ligne.
          </p>
        </div>
        <FormField
          name="canonical"
          label="Domaine principal (facultatif)"
          hint="Les autres domaines y sont redirigés."
          maxLength={253}
          required={false}
          invalid={invalid.has("canonical")}
        />
        <FormField
          name="edge"
          label="Service placé devant le WAF"
          placeholder="Choisir un service"
          options={[
            { value: NO_EDGE, label: "Aucun" },
            { value: "cloudflare", label: "Cloudflare" },
            { value: "proxy", label: "Proxy de la startup" },
          ]}
          onValueChange={setEdge}
          invalid={invalid.has("edge")}
        />
        {edge === "cloudflare" && (
          <FormField
            name="edge_zones"
            label="Zones Cloudflare (facultatif)"
            hint="Saisissez une zone par ligne."
            rows={2}
            maxLength={2000}
            required={false}
            invalid={invalid.has("edge_zones")}
          />
        )}
        <FormField
          name="host_header"
          label="En-tête Host envoyé à l'app"
          options={[
            { value: "visitor", label: "Domaine demandé par le visiteur" },
            { value: "upstream", label: "Domaine de l'origine" },
          ]}
          invalid={invalid.has("host_header")}
        />
        <div>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Contrôler
          </Button>
        </div>
      </form>
      <div role="status">
        {result?.ok && <CheckVerdict check={result.data} />}
        {result?.ok === false && <PrepareFailure failure={result} unavailable="Contrôle indisponible" />}
      </div>
      {result?.ok && result.data.valid && <CheckOutput check={result.data} />}
    </>
  );
}
