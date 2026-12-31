import { Echec, SansStartup } from "@/components/messages";
import { Page } from "@/components/page";
import { lireMoi } from "@/lib/api";
import type { Moi } from "@/lib/api/schemas";
import { voitDesApps } from "@/lib/roles";

/** Rend la page aux seuls rôles qui ont des apps. Chaque API refait ce contrôle de son côté. */
export async function Garde({ titre, children }: { titre: string; children: (moi: Moi) => React.ReactNode }) {
  const moi = await lireMoi();
  if (!moi.ok) {
    return (
      <Page titre={titre}>
        <Echec echec={moi} />
      </Page>
    );
  }
  if (!voitDesApps(moi.data)) {
    return (
      <Page titre={titre}>
        <SansStartup />
      </Page>
    );
  }
  return children(moi.data);
}
