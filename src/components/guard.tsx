import { FailureMessage, NoStartup } from "@/components/messages";
import { Page } from "@/components/page";
import { getMe } from "@/lib/api";
import type { Me } from "@/lib/api/schemas";
import { canSeeApps } from "@/lib/roles";

/** Renders the page only for roles that own apps. Each API runs the same check on its side. */
export async function Guard({ title, children }: { title: string; children: (me: Me) => React.ReactNode }) {
  const me = await getMe();
  if (!me.ok) {
    return (
      <Page title={title}>
        <FailureMessage failure={me} />
      </Page>
    );
  }
  if (!canSeeApps(me.data)) {
    return (
      <Page title={title}>
        <NoStartup />
      </Page>
    );
  }
  return children(me.data);
}
