import type { Metadata } from "next";
import { AutoRefresh } from "@/components/auto-refresh";
import { BrowserNotifications } from "@/components/browser-notifications";
import { Guard } from "@/components/guard";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import {
  EditInfraAlertButton,
  MuteInfraAlertButton,
  UnmuteInfraAlertButton,
} from "@/components/operations/infra-alert-buttons";
import { Page, Section } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { TeamAlerts } from "@/components/team-alerts";
import { getInfraAlerts } from "@/lib/api";
import {
  durationLabel,
  formatDate,
  formatNumber,
  infraAlertStatus,
  readableTemplate,
  severityLabel,
} from "@/lib/labels";
import { isSecops } from "@/lib/roles";

const TITLE = "Alertes";

export const metadata: Metadata = { title: TITLE };

export default function AlertsPage() {
  return (
    <Guard title={TITLE}>
      {(me) => (
        <Page title={TITLE}>
          <AutoRefresh />
          <TeamAlerts me={me} />
          <BrowserNotifications me={me} />
          {isSecops(me) && <InfraAlerts />}
        </Page>
      )}
    </Guard>
  );
}

async function InfraAlerts() {
  const alerts = await getInfraAlerts();
  if (!alerts.ok) {
    return (
      <Section title="Infrastructure">
        <FailureMessage failure={alerts} subject="Alertes d'infrastructure" />
      </Section>
    );
  }
  const { items } = alerts.data;
  return (
    <Section title="Infrastructure">
      {items.length === 0 ? (
        <EmptyMessage title="Aucune alerte">Vérifiez les règles chargées par la supervision.</EmptyMessage>
      ) : (
        <ResponsiveTable columns={["Alerte", "Gravité", "Seuil", "Durée", "État", "Actions"]}>
          {items.map((alert) => {
            const { settings } = alert;
            return (
              <ResponsiveRow key={`${alert.name} ${settings.query}`}>
                <ResponsiveCell className="md:min-w-48 md:whitespace-normal">
                  <span className="font-medium wrap-anywhere">{alert.name}</span>
                  <span className="text-muted-foreground block text-xs">{readableTemplate(settings.message)}</span>
                </ResponsiveCell>
                <ResponsiveCell label="Gravité">{severityLabel(settings.severity)}</ResponsiveCell>
                <ResponsiveCell label="Seuil" className="md:whitespace-normal">
                  {settings.threshold === null ? "Dans la requête" : formatNumber(settings.threshold)}
                </ResponsiveCell>
                <ResponsiveCell label="Durée">{durationLabel(settings.for)}</ResponsiveCell>
                <ResponsiveCell label="État" className="md:min-w-36 md:whitespace-normal">
                  <StatusBadge {...infraAlertStatus(alert)} />
                  {alert.editable && alert.since && (
                    <span className="text-muted-foreground block text-xs">Depuis le {formatDate(alert.since)}</span>
                  )}
                  {alert.muted_until && (
                    <span className="text-muted-foreground block text-xs">
                      Coupée jusqu'au {formatDate(alert.muted_until)}
                    </span>
                  )}
                </ResponsiveCell>
                <ResponsiveCell label="Actions">
                  {alert.editable ? (
                    <div className="flex flex-wrap gap-2">
                      <EditInfraAlertButton alert={alert} />
                      {alert.muted_until ? (
                        <UnmuteInfraAlertButton name={alert.name} />
                      ) : (
                        <MuteInfraAlertButton name={alert.name} />
                      )}
                    </div>
                  ) : (
                    <span className="text-muted-foreground">Aucune</span>
                  )}
                </ResponsiveCell>
              </ResponsiveRow>
            );
          })}
        </ResponsiveTable>
      )}
    </Section>
  );
}
