"use client";

import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { DialogClose } from "@/components/ui/dialog";
import type { ApiResult } from "@/lib/api/client";
import type { Operation, WriteApi } from "@/lib/api/schemas";
import { operationStatus, stepStatus } from "@/lib/labels";

const POLL_MS = 1_500;
const MAX_FAILURES = 3;

type Props = { api: WriteApi; id: string; successNote?: string; outcome?: (operationId: string) => React.ReactNode };

export function OperationProgress({ api, id, successNote, outcome }: Props) {
  const [operation, setOperation] = useState<Operation | null>(null);
  const [lost, setLost] = useState<"unavailable" | "unknown" | null>(null);

  useEffect(() => {
    if (lost) return;
    const controller = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    let failures = 0;

    const poll = async () => {
      const result = await readOperation(api, id, controller.signal);
      if (controller.signal.aborted) return;
      if (result?.ok) {
        failures = 0;
        setOperation(result.data);
        if (result.data.status !== "running") return;
      } else if (result?.code === "not_found") {
        return setLost("unknown");
      } else if (++failures === MAX_FAILURES) {
        return setLost("unavailable");
      }
      timer = setTimeout(poll, POLL_MS);
    };
    poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [api, id, lost]);

  const isRunning = !operation || operation.status === "running";

  return (
    <>
      <div className="flex items-center gap-2">
        <h3 className="font-medium">Opération</h3>
        <span role="status">
          <StatusBadge {...operationStatus(operation?.status ?? "running")} />
        </span>
      </div>

      {operation && (
        <ol className="divide-y rounded-lg border">
          {operation.steps.map((step) => (
            <li key={step.name} className="flex items-start justify-between gap-3 px-3 py-2">
              <div className="min-w-0 wrap-anywhere">
                <p>{step.name}</p>
                {step.detail && (step.result !== "skipped" || operation.status !== "failed") && (
                  <p className="text-muted-foreground text-xs">{step.detail}</p>
                )}
              </div>
              <StatusBadge {...stepStatus(step.result)} />
            </li>
          ))}
        </ol>
      )}

      {operation?.error && (
        <Alert variant="destructive">
          <CircleAlert />
          <AlertTitle>Opération arrêtée</AlertTitle>
          <AlertDescription>
            <p>{operation.error.detail ?? "Transmettez l'identifiant à secops."}</p>
            <p className="text-xs break-all">Identifiant : {operation.id}</p>
          </AlertDescription>
        </Alert>
      )}

      {lost && (
        <Alert>
          <CircleAlert />
          <AlertTitle>{lost === "unknown" ? "Suivi indisponible" : "Suivi interrompu"}</AlertTitle>
          <AlertDescription>
            {lost === "unknown"
              ? "Consultez le résultat dans l'historique."
              : "Reprenez le suivi. Si l'erreur persiste, rechargez la page et consultez l'historique."}
          </AlertDescription>
        </Alert>
      )}

      {isRunning && !lost && (
        <p className="text-muted-foreground">
          {outcome
            ? "Gardez cette fenêtre ouverte jusqu'à la fin de l'opération."
            : "Vous pouvez fermer cette fenêtre. L'opération continue."}
        </p>
      )}

      {operation?.status === "succeeded" && successNote && <p>{successNote}</p>}
      {operation?.status === "succeeded" && outcome?.(operation.id)}

      <div className="flex flex-wrap items-center justify-end gap-2">
        {(!outcome || lost || operation?.error) && (
          <Link href="/history" className="mr-auto underline underline-offset-4">
            Voir l&apos;historique
          </Link>
        )}
        {lost === "unavailable" && <Button onClick={() => setLost(null)}>Reprendre le suivi</Button>}
        <DialogClose render={<Button variant="outline" />}>Fermer</DialogClose>
      </div>
    </>
  );
}

async function readOperation(api: WriteApi, id: string, signal: AbortSignal): Promise<ApiResult<Operation> | null> {
  try {
    const response = await fetch(`/api/operations/${id}?api=${api}`, { signal });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}
