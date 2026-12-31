import type { Metadata } from "next";
import { Guard } from "@/components/guard";
import { EmptyMessage, FailureMessage } from "@/components/messages";
import { ConnectPlatformButton, DisconnectPlatformButton } from "@/components/operations/platform-buttons";
import { Page } from "@/components/page";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { getPlatforms } from "@/lib/api";
import { formatDate, PLATFORM, PLATFORM_STATUS, regionLabel } from "@/lib/labels";

export const metadata: Metadata = { title: "Plateformes" };

export default function PlatformsPage() {
  return <Guard title="Plateformes">{() => <Platforms />}</Guard>;
}

async function Platforms() {
  const platforms = await getPlatforms();
  if (!platforms.ok) {
    return (
      <Page title="Plateformes">
        <FailureMessage failure={platforms} subject="Plateformes" />
      </Page>
    );
  }
  const { items } = platforms.data;
  return (
    <Page title="Plateformes" actions={<ConnectPlatformButton />}>
      {items.length === 0 ? (
        <EmptyMessage title="Aucune plateforme branchée">Branchez un hôte Coolify ou un projet Scaleway.</EmptyMessage>
      ) : (
        <ResponsiveTable
          columns={[
            "Hôte ou projet",
            "Plateforme",
            "Startup",
            "État",
            "Branchement",
            "Dernière ligne reçue",
            "Actions",
          ]}
        >
          {items.map((item) => {
            const region = item.platform === "scaleway" ? item.region : null;
            return (
              <ResponsiveRow key={`${item.platform}/${region}/${item.target}`}>
                <ResponsiveCell className="font-medium wrap-anywhere">{item.target}</ResponsiveCell>
                <ResponsiveCell label="Plateforme">
                  {PLATFORM[item.platform]}
                  {region && <span className="text-muted-foreground block text-xs">{regionLabel(region)}</span>}
                </ResponsiveCell>
                <ResponsiveCell label="Startup">{item.startup}</ResponsiveCell>
                <ResponsiveCell label="État">
                  <StatusBadge {...PLATFORM_STATUS[item.status]} />
                </ResponsiveCell>
                <ResponsiveCell label="Branchement">{formatDate(item.connected_at)}</ResponsiveCell>
                <ResponsiveCell label="Dernière ligne reçue">
                  {item.last_line_at ? formatDate(item.last_line_at) : "Aucune"}
                </ResponsiveCell>
                <ResponsiveCell label="Actions">
                  <DisconnectPlatformButton platform={item} />
                </ResponsiveCell>
              </ResponsiveRow>
            );
          })}
        </ResponsiveTable>
      )}
    </Page>
  );
}
