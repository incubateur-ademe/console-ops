"use client";

import Link from "next/link";
import { useId, useState } from "react";
import { ConformityProblems } from "@/components/conformity-problems";
import { Spinner, WriteFailure } from "@/components/operations/operation-dialog";
import { settle } from "@/components/operations/settle";
import { StatusBadge } from "@/components/status-badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ApiResult } from "@/lib/api/client";
import { LOG_LINE_MAX_LENGTH, type LogLineCheck } from "@/lib/api/schemas";
import { LOG_LINE } from "@/lib/labels";
import { submitLogLine } from "./actions";

export function LogCheckForm() {
  const id = useId();
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ApiResult<LogLineCheck>>();

  const check = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    const line = String(new FormData(event.currentTarget).get("line"));
    setPending(true);
    setResult(undefined);
    setResult(await settle(submitLogLine(line)));
    setPending(false);
  };

  const edit = ({ target }: React.ChangeEvent<HTMLTextAreaElement>) => {
    const isTooLong = target.value.trim().length > LOG_LINE_MAX_LENGTH;
    target.setCustomValidity(isTooLong ? "Collez une ligne de 65 536 caractères au plus." : "");
    setResult(undefined);
  };

  return (
    <>
      {/* POST keeps the pasted line out of the URL when the form is sent before hydration. */}
      <form method="post" onSubmit={check} className="flex flex-col gap-3 text-sm">
        <label htmlFor={id} className="font-medium">
          Ligne de log
        </label>
        <textarea
          id={id}
          name="line"
          required
          readOnly={pending}
          rows={8}
          onChange={edit}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          aria-describedby={`${id}-hint`}
          aria-invalid={(result?.ok === false && result.code === "invalid_params") || undefined}
          className="border-input focus-visible:border-ring focus-visible:ring-ring/50 dark:bg-input/30 aria-invalid:border-destructive w-full rounded-lg border bg-transparent px-2.5 py-2 font-mono text-base break-all outline-none focus-visible:ring-3 md:text-sm"
        />
        <p id={`${id}-hint`} className="text-muted-foreground">
          Relisez aussi le champ <code>message</code> : les noms et les adresses postales n'y sont pas détectés.
        </p>
        <div>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Contrôler
          </Button>
        </div>
      </form>
      <div role="status">
        {result?.ok && <CheckResult check={result.data} />}
        {result?.ok === false && <WriteFailure failure={result} />}
      </div>
    </>
  );
}

function CheckResult({ check }: { check: LogLineCheck }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Résultat</h2>
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        <div>
          <StatusBadge {...LOG_LINE[check.status]} />
        </div>
        {check.problems.length > 0 && (
          <>
            <ConformityProblems problems={check.problems} />
            <p>
              <Link href="/docs/log-format" className="underline underline-offset-4">
                Consultez le format des logs
              </Link>
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
