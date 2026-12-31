import { Suspense } from "react";
import { AccountMenu, AppSidebar } from "@/components/navigation";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { getMe } from "@/lib/api";
import { getDocsGroups } from "@/lib/docs";
import { ROLE } from "@/lib/labels";
import { canSeeApps, canSeeAttribution } from "@/lib/roles";

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <SidebarProvider>
      <AppSidebar>
        <Suspense>
          <CurrentAccountMenu />
        </Suspense>
      </AppSidebar>
      <SidebarInset className="min-w-0">
        <div className="flex h-12 items-center gap-2 border-b px-4 md:hidden">
          <SidebarTrigger aria-label="Ouvrir le menu" />
          <span className="text-sm font-semibold">Console OPS</span>
        </div>
        {children}
      </SidebarInset>
    </SidebarProvider>
  );
}

async function CurrentAccountMenu() {
  const me = await getMe();
  return (
    <AccountMenu
      account={me.ok ? { name: me.data.user, role: ROLE[me.data.role] } : null}
      showPages={me.ok && canSeeApps(me.data)}
      showAttribution={me.ok && canSeeAttribution(me.data)}
      docs={getDocsGroups()}
    />
  );
}
