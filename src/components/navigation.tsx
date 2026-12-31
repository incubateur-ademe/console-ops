"use client";

import { AppWindow, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";

const ENTREES = [
  { href: "/apps", libelle: "Apps", Icone: AppWindow },
  { href: "/waf", libelle: "WAF", Icone: ShieldCheck },
];

type Props = { compte: { nom: string; role: string } | null; avecPages: boolean };

export function Navigation({ compte, avecPages }: Props) {
  const chemin = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <Sidebar>
      <SidebarHeader>
        <Link href="/" className="px-2 py-1.5 text-sm font-semibold">
          Console OPS
        </Link>
      </SidebarHeader>
      <SidebarContent>
        {avecPages && (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {ENTREES.map(({ href, libelle, Icone }) => {
                  const actif = chemin === href || chemin.startsWith(`${href}/`);
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={actif}
                        render={
                          <Link
                            href={href}
                            aria-current={actif ? "page" : undefined}
                            onClick={() => setOpenMobile(false)}
                          />
                        }
                      >
                        <Icone />
                        <span>{libelle}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      {compte && (
        <SidebarFooter>
          <div className="px-2 py-1.5 text-sm">
            <p className="truncate font-medium">{compte.nom}</p>
            <p className="text-muted-foreground truncate text-xs">{compte.role}</p>
          </div>
        </SidebarFooter>
      )}
    </Sidebar>
  );
}
