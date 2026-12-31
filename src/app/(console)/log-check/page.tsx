import type { Metadata } from "next";
import { Guard } from "@/components/guard";
import { LogCheckForm } from "@/components/log-check/form";
import { Page } from "@/components/page";

const TITLE = "Contrôle d'une ligne de log";

export const metadata: Metadata = { title: TITLE };

export default function LogCheckPage() {
  return (
    <Guard title={TITLE}>
      {() => (
        <Page title={TITLE} parent={{ label: "Apps", href: "/apps" }}>
          <LogCheckForm />
        </Page>
      )}
    </Guard>
  );
}
