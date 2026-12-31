import { Navigation } from "@/components/navigation";
import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { lireMoi } from "@/lib/api";
import { ROLE } from "@/lib/libelles";
import { voitDesApps } from "@/lib/roles";

export default async function Layout({ children }: { children: React.ReactNode }) {
  const moi = await lireMoi();
  return (
    <SidebarProvider>
      <Navigation
        compte={moi.ok ? { nom: moi.data.user, role: ROLE[moi.data.role] } : null}
        avecPages={moi.ok && voitDesApps(moi.data)}
      />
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
