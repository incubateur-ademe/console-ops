import { EmptyMessage, FailureMessage } from "@/components/messages";
import {
  type AlertApp,
  CreateAlertButton,
  DeleteAlertButton,
  EditAlertButton,
  TestAlertButton,
  ToggleAlertButton,
} from "@/components/operations/alert-buttons";
import {
  AddRecipientButton,
  DeleteRecipientButton,
  ReplaceAddressButton,
} from "@/components/operations/recipient-buttons";
import { Section } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { getAlerts, getApps, getRecipients } from "@/lib/api";
import type { Alert, App, Me, Recipient } from "@/lib/api/schemas";
import { alertStatus, conditionLabel, formatDate, measureLabel, recipientTypeLabel } from "@/lib/labels";
import { isSecops } from "@/lib/roles";

type Choices = { apps: AlertApp[]; recipients: Recipient[] };

const recipientNames = ({ settings }: Alert) => settings.recipients.join(", ") || "Aucun";

function attributedApps(apps: App[]): AlertApp[] {
  const byKey = new Map<string, AlertApp>();
  for (const { name, startup } of apps) if (startup) byKey.set(`${startup}/${name}`, { name, startup });
  return [...byKey.values()].sort((a, b) => a.startup.localeCompare(b.startup) || a.name.localeCompare(b.name));
}

export async function TeamAlerts({ me }: { me: Me }) {
  const [alerts, recipients, apps] = await Promise.all([getAlerts(), getRecipients(), getApps()]);
  const showStartup = isSecops(me) || me.startups.length > 1;
  const ownApps = apps.ok ? attributedApps(apps.data.items) : [];
  const choices = apps.ok && recipients.ok ? { apps: ownApps, recipients: recipients.data.items } : undefined;
  const startups = isSecops(me) ? [...new Set(ownApps.map(({ startup }) => startup))] : me.startups;
  return (
    <>
      {alerts.ok && alerts.data.items.length > 0 && (
        <Section title="En cours">
          <FiringAlerts alerts={alerts.data.items} />
        </Section>
      )}
      <Section
        title="Configurées"
        actions={alerts.ok && choices && choices.apps.length > 0 && <CreateAlertButton {...choices} />}
      >
        {!alerts.ok ? (
          <FailureMessage failure={alerts} subject="Alertes" />
        ) : alerts.data.items.length === 0 ? (
          <EmptyMessage title="Aucune alerte">
            {apps.ok && ownApps.length === 0
              ? "Branchez une app pour créer une alerte."
              : "Créez une alerte sur une de vos apps."}
          </EmptyMessage>
        ) : (
          <ConfiguredAlerts alerts={alerts.data.items} choices={choices} showStartup={showStartup} />
        )}
      </Section>
      <Section
        title="Destinataires"
        actions={recipients.ok && startups.length > 0 && <AddRecipientButton startups={startups} />}
      >
        {!recipients.ok ? (
          <FailureMessage failure={recipients} subject="Destinataires" />
        ) : recipients.data.items.length === 0 ? (
          <EmptyMessage title="Aucun destinataire">
            Ajoutez un canal Teams, une adresse mail ou un webhook.
          </EmptyMessage>
        ) : (
          <RecipientList recipients={recipients.data.items} showStartup={showStartup} />
        )}
      </Section>
    </>
  );
}

function FiringAlerts({ alerts }: { alerts: Alert[] }) {
  const firing = alerts.filter(({ state }) => state === "firing");
  const unknown = alerts.filter(({ enabled, state }) => enabled && state !== "ok" && state !== "firing").length;
  return (
    <>
      {firing.length > 0 && (
        <ResponsiveTable columns={["Alerte", "Condition", "Depuis", "Destinataires"]}>
          {firing.map((alert) => {
            const measure = measureLabel(alert);
            return (
              <ResponsiveRow key={alert.id}>
                <ResponsiveCell className="md:min-w-48 md:whitespace-normal">
                  <span className="font-medium wrap-anywhere">{alert.name}</span>
                  <span className="text-muted-foreground block text-xs">{alert.settings.app}</span>
                </ResponsiveCell>
                <ResponsiveCell label="Condition" className="md:whitespace-normal">
                  {conditionLabel(alert.settings)}
                  {measure && <span className="text-muted-foreground block text-xs">Mesure : {measure}</span>}
                </ResponsiveCell>
                <ResponsiveCell label="Depuis">{alert.since ? formatDate(alert.since) : "Inconnu"}</ResponsiveCell>
                <ResponsiveCell label="Destinataires" className="md:whitespace-normal">
                  {recipientNames(alert)}
                </ResponsiveCell>
              </ResponsiveRow>
            );
          })}
        </ResponsiveTable>
      )}
      {(unknown > 0 || firing.length === 0) && (
        <p className="text-muted-foreground text-sm">
          {unknown > 0 ? `État inconnu pour ${unknown} alerte${unknown > 1 ? "s" : ""}` : "Aucune alerte en cours"}
        </p>
      )}
    </>
  );
}

type ConfiguredProps = { alerts: Alert[]; choices?: Choices; showStartup: boolean };

function ConfiguredAlerts({ alerts, choices, showStartup }: ConfiguredProps) {
  return (
    <ResponsiveTable columns={["Alerte", "Condition", "Destinataires", "État", "Actions"]}>
      {alerts.map((alert) => {
        const { name, startup, settings, enabled } = alert;
        return (
          <ResponsiveRow key={alert.id}>
            <ResponsiveCell className="md:min-w-40 md:whitespace-normal">
              <span className="font-medium wrap-anywhere">{name}</span>
              <span className="text-muted-foreground block text-xs">
                {settings.app}
                {showStartup && `, startup ${startup}`}
              </span>
            </ResponsiveCell>
            <ResponsiveCell label="Condition" className="md:whitespace-normal">
              {conditionLabel(settings)}
            </ResponsiveCell>
            <ResponsiveCell label="Destinataires" className="md:whitespace-normal">
              {recipientNames(alert)}
            </ResponsiveCell>
            <ResponsiveCell label="État">
              <StatusBadge {...alertStatus(alert)} />
            </ResponsiveCell>
            <ResponsiveCell label="Actions" className="md:whitespace-normal">
              <div className="flex flex-wrap gap-2">
                {settings.recipients.length > 0 && <TestAlertButton name={name} startup={startup} />}
                {choices && <EditAlertButton alert={alert} {...choices} />}
                <ToggleAlertButton name={name} startup={startup} enabled={enabled} />
                <DeleteAlertButton name={name} startup={startup} />
              </div>
            </ResponsiveCell>
          </ResponsiveRow>
        );
      })}
    </ResponsiveTable>
  );
}

function RecipientList({ recipients, showStartup }: { recipients: Recipient[]; showStartup: boolean }) {
  return (
    <ResponsiveTable columns={["Nom", "Type", ...(showStartup ? ["Startup"] : []), "Alertes", "Adresse", "Actions"]}>
      {recipients.map((recipient) => {
        const { name, startup, type, address_set, used_by } = recipient;
        return (
          <ResponsiveRow key={`${startup}/${name}`}>
            <ResponsiveCell className="md:whitespace-normal">
              <span className="font-medium wrap-anywhere">{name}</span>
            </ResponsiveCell>
            <ResponsiveCell label="Type">{recipientTypeLabel(type)}</ResponsiveCell>
            {showStartup && <ResponsiveCell label="Startup">{startup}</ResponsiveCell>}
            <ResponsiveCell label="Alertes" className="md:whitespace-normal">
              {used_by.join(", ") || "Aucune"}
            </ResponsiveCell>
            <ResponsiveCell label="Adresse">
              <StatusBadge
                {...(address_set
                  ? { label: "Enregistrée", tone: "ok" as const }
                  : { label: "À ressaisir", tone: "error" as const })}
              />
            </ResponsiveCell>
            <ResponsiveCell label="Actions">
              <div className="flex flex-wrap gap-2">
                <ReplaceAddressButton recipient={recipient} />
                <DeleteRecipientButton name={name} startup={startup} />
              </div>
            </ResponsiveCell>
          </ResponsiveRow>
        );
      })}
    </ResponsiveTable>
  );
}
