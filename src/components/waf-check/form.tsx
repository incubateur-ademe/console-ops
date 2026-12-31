"use client";

import { useId, useRef, useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { FormField } from "@/components/operations/form-field";
import { PrepareFailure, Spinner } from "@/components/operations/operation-dialog";
import { settle } from "@/components/operations/settle";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiResult } from "@/lib/api/client";
import type { WafAppCheck, WafAppRequest } from "@/lib/api/schemas";
import { submitWafApp } from "./actions";

const readRequest = (data: FormData): WafAppRequest => {
  const text = (name: string) => String(data.get(name) ?? "").trim();
  return {
    app: text("app"),
    stage: text("stage") as WafAppRequest["stage"],
    platform: text("platform"),
    repo: text("repo"),
    branch: text("branch"),
    hosts: text("hosts").split(/[\s,]+/),
  };
};

export function WafCheckForm() {
  const id = useId();
  const attempt = useRef(0);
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
        <div>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Contrôler
          </Button>
        </div>
      </form>
      <div role="status">
        {result?.ok && <CheckResult check={result.data} />}
        {result?.ok === false && <PrepareFailure failure={result} unavailable="Contrôle indisponible" />}
      </div>
    </>
  );
}

function CheckResult({ check }: { check: WafAppCheck }) {
  const { valid, messages, block } = check;
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Résultat</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <StatusBadge {...(valid ? { label: "Valide", tone: "ok" } : { label: "À corriger", tone: "error" })} />
        </div>
        {messages.length > 0 && (
          <ul className="flex list-disc flex-col gap-1 pl-5 wrap-anywhere">
            {messages.map((message) => (
              <li key={message}>{message}</li>
            ))}
          </ul>
        )}
        {valid && block !== null && (
          <>
            <p>Collez ce bloc dans la PR d&apos;ajout du WAF. Une fois la PR fusionnée, créez le WAF depuis sa page.</p>
            {/* biome-ignore lint/a11y/noNoninteractiveTabindex: a scrollable block must be reachable from the keyboard. */}
            <pre tabIndex={0} className="bg-muted overflow-x-auto rounded-lg p-3 text-xs">
              <code>{block}</code>
            </pre>
            <div>
              <CopyButton label="Copier le bloc" getText={() => block} />
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
