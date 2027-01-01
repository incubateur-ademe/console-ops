"use client";

import { Info } from "lucide-react";
import { useEffect, useState } from "react";
import { EmptyMessage } from "@/components/messages";
import { Section } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import type { PushSubscriptionEntry } from "@/lib/api/schemas";
import { browserName, currentEndpointHash, type PushSupport, pushSupport, subscribeBrowser } from "@/lib/browser-push";
import { formatDate } from "@/lib/labels";
import { FormField } from "./form-field";
import { OperationDialog } from "./operation-dialog";

const INSTRUCTION: Record<PushSupport, string> = {
  ready: "Activez les notifications sur ce navigateur.",
  blocked: "Autorisez les notifications de la console dans les réglages du navigateur, puis rechargez la page.",
  home_screen: "Ajoutez la console à l'écran d'accueil, puis ouvrez-la depuis son icône.",
  unsupported: "Ouvrez la console dans un navigateur qui accepte les notifications.",
};

const REFUSAL = {
  denied: { title: "Notifications bloquées", hint: INSTRUCTION.blocked },
  dismissed: {
    title: "Notifications non autorisées",
    hint: "Acceptez la demande du navigateur, puis recommencez.",
  },
  failed: {
    title: "Abonnement du navigateur impossible",
    hint: "Vérifiez que le navigateur accepte les notifications push, puis recommencez.",
  },
};

type Browser = { support: PushSupport; hash: string | null };
type Props = {
  publicKey: string;
  /** `null` covers the alerts of every startup. */
  scopes: (string | null)[];
  subscriptions: PushSubscriptionEntry[];
};

export function PushSubscriptions({ publicKey, scopes, subscriptions }: Props) {
  const [browser, setBrowser] = useState<Browser>();
  // biome-ignore lint/correctness/useExhaustiveDependencies: the browser may have subscribed since the last refresh.
  useEffect(() => {
    const support = pushSupport();
    if (support !== "ready") {
      setBrowser({ support, hash: null });
      return;
    }
    currentEndpointHash()
      .catch(() => null)
      .then((hash) => setBrowser({ support, hash }));
  }, [subscriptions]);

  const isCurrent = (entry: PushSubscriptionEntry) => browser?.hash === entry.endpoint_hash;
  const inactiveScopes = scopes.filter((scope) => !subscriptions.some((s) => s.startup === scope && isCurrent(s)));
  const instruction = browser && INSTRUCTION[browser.support];

  return (
    <Section
      title="Notifications du navigateur"
      actions={
        browser?.support === "ready" &&
        inactiveScopes.length > 0 && (
          <SubscribeButton
            publicKey={publicKey}
            scopes={inactiveScopes}
            defaultName={subscriptions.find(isCurrent)?.name ?? availableName(subscriptions)}
          />
        )
      }
    >
      {subscriptions.length === 0 ? (
        <EmptyMessage title="Aucun navigateur abonné">{instruction}</EmptyMessage>
      ) : (
        <>
          <SubscriptionList subscriptions={subscriptions} isCurrent={isCurrent} />
          {browser && browser.support !== "ready" && <p className="text-muted-foreground text-sm">{instruction}</p>}
        </>
      )}
    </Section>
  );
}

type ListProps = {
  subscriptions: PushSubscriptionEntry[];
  isCurrent: (entry: PushSubscriptionEntry) => boolean;
};

function SubscriptionList({ subscriptions, isCurrent }: ListProps) {
  return (
    <ResponsiveTable columns={["Navigateur", "Startup", "Activées le", "Actions"]}>
      {subscriptions.map((entry) => (
        <ResponsiveRow key={`${entry.startup ?? ""}/${entry.name}`}>
          <ResponsiveCell className="md:min-w-48 md:whitespace-normal">
            <span className="flex flex-wrap items-center gap-2">
              <span className="font-medium wrap-anywhere">{entry.name}</span>
              {isCurrent(entry) && <Badge variant="secondary">Ce navigateur</Badge>}
            </span>
          </ResponsiveCell>
          <ResponsiveCell label="Startup">{entry.startup ?? "Toutes"}</ResponsiveCell>
          <ResponsiveCell label="Activées le">{formatDate(entry.created_at)}</ResponsiveCell>
          <ResponsiveCell label="Actions">
            <OperationDialog
              trigger="Désactiver"
              title={`Désactiver les notifications de ${entry.name}`}
              submit="Désactiver"
              unavailable="Désactivation indisponible"
              variant="outline"
              size="sm"
              request={{ action: "push.unsubscribe", startup: entry.startup, target: entry.name }}
            />
          </ResponsiveCell>
        </ResponsiveRow>
      ))}
    </ResponsiveTable>
  );
}

function availableName(subscriptions: PushSubscriptionEntry[]): string {
  const taken = new Set(subscriptions.map(({ name }) => name));
  const name = browserName();
  let candidate = name;
  for (let rank = 2; taken.has(candidate); rank++) candidate = `${name} ${rank}`;
  return candidate;
}

type SubscribeProps = Pick<Props, "publicKey" | "scopes"> & { defaultName: string };

function SubscribeButton({ publicKey, scopes, defaultName }: SubscribeProps) {
  const [refusal, setRefusal] = useState<keyof typeof REFUSAL>();
  const startups = scopes.filter((scope) => scope !== null);
  return (
    <OperationDialog
      trigger="Activer sur ce navigateur"
      title="Activer les notifications"
      submit="Activer"
      unavailable="Activation indisponible"
      request={{
        build: async (data) => {
          setRefusal(undefined);
          const result = await subscribeBrowser(publicKey);
          if (!result.ok) {
            setRefusal(result.reason);
            return null;
          }
          return {
            action: "push.subscribe",
            startup: String(data.get("startup") ?? "") || (scopes[0] ?? null),
            target: String(data.get("target") ?? "").trim(),
            params: result.params,
          };
        },
        fields: (invalid) => (
          <>
            {startups.length > 1 && (
              <FormField
                name="startup"
                label="Startup"
                placeholder="Choisir une startup"
                options={startups}
                invalid={invalid.has("startup")}
              />
            )}
            <FormField
              name="target"
              label="Nom du navigateur"
              defaultValue={defaultName}
              hint="Donnez un nom différent à chaque navigateur."
              invalid={invalid.has("target")}
            />
            {refusal && (
              <Alert role="alert">
                <Info />
                <AlertTitle>{REFUSAL[refusal].title}</AlertTitle>
                <AlertDescription>{REFUSAL[refusal].hint}</AlertDescription>
              </Alert>
            )}
          </>
        ),
      }}
    />
  );
}
