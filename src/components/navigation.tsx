"use client";

import { AppWindow, History, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ThemeToggle } from "@/components/theme-toggle";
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

const ENTRIES = [
  { href: "/apps", label: "Apps", Icon: AppWindow },
  { href: "/waf", label: "WAF", Icon: ShieldCheck },
  { href: "/history", label: "Historique", Icon: History },
];

export function AppSidebar({ children }: { children: React.ReactNode }) {
  return (
    <Sidebar>
      <SidebarHeader>
        <Link href="/" className="px-2 py-1.5 text-sm font-semibold">
          Console OPS
        </Link>
      </SidebarHeader>
      {children}
      <div className="mt-auto p-4 pt-2">
        <ThemeToggle />
      </div>
    </Sidebar>
  );
}

type Props = { account: { name: string; role: string } | null; showPages: boolean };

export function AccountMenu({ account, showPages }: Props) {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  return (
    <>
      <SidebarContent>
        {showPages && (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {ENTRIES.map(({ href, label, Icon }) => {
                  const active = pathname === href || pathname.startsWith(`${href}/`);
                  return (
                    <SidebarMenuItem key={href}>
                      <SidebarMenuButton
                        isActive={active}
                        render={
                          <Link
                            href={href}
                            aria-current={active ? "page" : undefined}
                            onClick={() => setOpenMobile(false)}
                          />
                        }
                      >
                        <Icon />
                        <span>{label}</span>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      {account && (
        <SidebarFooter>
          <div className="px-2 py-1.5 text-sm">
            <p className="truncate font-medium">{account.name}</p>
            <p className="text-muted-foreground truncate text-xs">{account.role}</p>
          </div>
        </SidebarFooter>
      )}
    </>
  );
}
