"use client";

import { CircleAlert, Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { CopyButton } from "@/components/copy-button";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { ApiResult } from "@/lib/api/client";
import type { Credential } from "@/lib/api/schemas";
import { writeFailureMessage } from "@/lib/labels";
import { readCredential } from "./actions";
import { settle } from "./settle";

export function PlatformCredential({ operationId }: { operationId: string }) {
  const [pending, setPending] = useState(false);
  const [result, setResult] = useState<ApiResult<Credential> | null>(null);

  const reveal = async () => {
    setPending(true);
    setResult(await settle(readCredential(operationId)));
    setPending(false);
  };

  return (
    <section className="flex flex-col gap-3">
      <h3 className="font-medium">Reste à faire</h3>
      <ol className="flex list-decimal flex-col gap-1 pl-5">
        <li>Affichez l&apos;identifiant d&apos;envoi et copiez ses valeurs.</li>
        <li>
          Sur Coolify, installez l&apos;agent de collecte sur l&apos;hôte. Sur Scaleway, créez l&apos;export Cockpit du
          projet.
        </li>
        <li>Renseignez-y les valeurs copiées.</li>
      </ol>
      {result?.ok ? (
        <>
          <dl className="divide-y rounded-lg border">
            {result.data.fields.map((field) => (
              <CredentialField key={field.name} {...field} />
            ))}
          </dl>
          <p role="status">Copiez ces valeurs avant de fermer. Elles ne seront plus affichées.</p>
        </>
      ) : (
        <>
          {result && <CredentialFailure code={result.code} requestId={result.requestId} />}
          {result?.code !== "not_found" && (
            <>
              <p className="text-muted-foreground">Affichage possible une seule fois, dans les 15 minutes.</p>
              <Button className="self-start" disabled={pending} onClick={reveal}>
                Afficher l&apos;identifiant
              </Button>
            </>
          )}
        </>
      )}
    </section>
  );
}

function CredentialField({ name, value, secret }: Credential["fields"][number]) {
  const [shown, setShown] = useState(!secret);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="flex items-center justify-between gap-3 px-3 py-2">
      <div className="min-w-0">
        <dt className="text-muted-foreground">{name}</dt>
        <dd className="font-mono wrap-anywhere">
          {shown ? (
            value
          ) : (
            <span role="img" aria-label="Valeur masquée">
              ••••••••••••
            </span>
          )}
        </dd>
      </div>
      <div className="flex shrink-0 gap-1">
        {secret && (
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label={`${shown ? "Masquer" : "Afficher"} ${name}`}
            onClick={() => setShown(!shown)}
          >
            <Icon aria-hidden />
          </Button>
        )}
        <CopyButton iconOnly label={`Copier ${name}`} getText={() => value} />
      </div>
    </div>
  );
}

function CredentialFailure({ code, requestId }: { code: string; requestId: string }) {
  const message =
    code === "not_found"
      ? {
          title: "Identifiant non disponible",
          hint: "Débranchez la plateforme, puis rebranchez-la pour en obtenir un autre.",
        }
      : writeFailureMessage(code);
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{message.title}</AlertTitle>
      <AlertDescription>
        <p>{message.hint}</p>
        <p className="text-xs break-all">Identifiant : {requestId}</p>
      </AlertDescription>
    </Alert>
  );
}
