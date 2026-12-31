"use client";

import { cn } from "cn";
import { LoaderCircle } from "lucide-react";
import Link, { useLinkStatus } from "next/link";
import { buttonVariants } from "@/components/ui/button";

export function ButtonLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className={cn(buttonVariants({ variant: "outline" }))}>
      {children}
      <PendingIndicator />
    </Link>
  );
}

function PendingIndicator() {
  const { pending } = useLinkStatus();
  return (
    <span role="status" className="empty:hidden">
      {pending && (
        <>
          <LoaderCircle aria-hidden className="motion-safe:animate-spin" />
          <span className="sr-only">Chargement</span>
        </>
      )}
    </span>
  );
}
