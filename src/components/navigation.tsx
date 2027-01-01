"use client";

import {
  AppWindow,
  ArrowLeft,
  Bell,
  BookOpen,
  Gauge,
  History,
  Link2,
  type LucideIcon,
  Server,
  ShieldCheck,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DocsSearch } from "@/components/docs/search";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import type { DocsGroup } from "@/lib/docs";

const ENTRIES = [
  { href: "/apps", label: "Apps", Icon: AppWindow },
  { href: "/ceilings", label: "Plafonds", Icon: Gauge },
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

type Props = {
  account: { name: string; role: string } | null;
  showPages: boolean;
  showSecopsPages: boolean;
  alertCount: React.ReactNode;
  docs: DocsGroup[];
};

export function AccountMenu({ account, showPages, showSecopsPages, alertCount, docs }: Props) {
  const inDocs = isActive(usePathname(), "/docs");
  return (
    <>
      <SidebarContent>
        {inDocs ? (
          <>
            <SidebarGroup>
              <SidebarGroupContent className="flex flex-col gap-2">
                <SidebarMenu>
                  <MenuLink href="/" label="Retour à la console" Icon={ArrowLeft} />
                </SidebarMenu>
                <DocsSearch />
              </SidebarGroupContent>
            </SidebarGroup>
            {docs.map(({ name, pages }) => (
              <SidebarGroup key={name}>
                <SidebarGroupLabel>{name}</SidebarGroupLabel>
                <SidebarGroupContent>
                  <SidebarMenu>
                    {pages.map((page) => (
                      <MenuLink key={page.url} href={page.url} label={page.name} />
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </SidebarGroup>
            ))}
          </>
        ) : (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>
                {showPages && (
                  <>
                    {ENTRIES.map((entry) => (
                      <MenuLink key={entry.href} {...entry} />
                    ))}
                    <MenuLink href="/alerts" label="Alertes" Icon={Bell} badge={alertCount} />
                  </>
                )}
                {showSecopsPages && (
                  <>
                    <MenuLink href="/platforms" label="Plateformes" Icon={Server} />
                    <MenuLink href="/attribution" label="Attribution" Icon={Link2} />
                  </>
                )}
                <MenuLink href="/docs" label="Documentation" Icon={BookOpen} />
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

type MenuLinkProps = { href: string; label: string; Icon?: LucideIcon; badge?: React.ReactNode };

function MenuLink({ href, label, Icon, badge }: MenuLinkProps) {
  const active = isActive(usePathname(), href);
  const { setOpenMobile } = useSidebar();
  return (
    <SidebarMenuItem>
      <SidebarMenuButton
        isActive={active}
        render={<Link href={href} aria-current={active ? "page" : undefined} onClick={() => setOpenMobile(false)} />}
      >
        {Icon && <Icon />}
        <span>{label}</span>
      </SidebarMenuButton>
      {badge}
    </SidebarMenuItem>
  );
}

function isActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
