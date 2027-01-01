import { EmptyMessage, FailureMessage } from "@/components/messages";
import { PushSubscriptions } from "@/components/operations/push-subscriptions";
import { Section } from "@/components/page";
import { getPushKey, getPushSubscriptions } from "@/lib/api";
import type { ApiFailure } from "@/lib/api/client";
import type { Me } from "@/lib/api/schemas";
import { isSecops } from "@/lib/roles";

export async function BrowserNotifications({ me }: { me: Me }) {
  const [key, subscriptions] = await Promise.all([getPushKey(), getPushSubscriptions()]);
  if (!subscriptions.ok) return <Unavailable failure={subscriptions} />;
  if (!key.ok) return <Unavailable failure={key} />;
  return (
    <PushSubscriptions
      publicKey={key.data.public_key}
      scopes={isSecops(me) ? [null] : me.startups}
      subscriptions={subscriptions.data.items}
    />
  );
}

function Unavailable({ failure }: { failure: ApiFailure }) {
  const { code, detail } = failure;
  const reason =
    code === "not_in_service"
      ? "Les notifications du navigateur ne sont pas encore en service."
      : code === "upstream_unavailable" && detail;
  return (
    <Section title="Notifications du navigateur">
      {reason ? (
        <EmptyMessage title="Notifications indisponibles">{reason}</EmptyMessage>
      ) : (
        <FailureMessage failure={failure} subject="Notifications du navigateur" />
      )}
    </Section>
  );
}
