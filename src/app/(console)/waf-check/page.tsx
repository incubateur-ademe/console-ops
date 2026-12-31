import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Guard } from "@/components/guard";
import { Page } from "@/components/page";
import { WafCheckForm } from "@/components/waf-check/form";
import { isSecops } from "@/lib/roles";

const TITLE = "Ajout d'un WAF";

export const metadata: Metadata = { title: TITLE };

export default function WafCheckPage() {
  return (
    <Guard title={TITLE}>
      {(me) => {
        if (!isSecops(me)) notFound();
        return (
          <Page title={TITLE} parent={{ label: "WAF", href: "/waf" }}>
            <WafCheckForm />
          </Page>
        );
      }}
    </Guard>
  );
}
