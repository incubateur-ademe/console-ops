"use client";

import { Check, Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";

type Props = { label: string; iconOnly?: boolean; className?: string; getText: () => string | Promise<string> };

export function CopyButton({ label, iconOnly, className, getText }: Props) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2000);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(await getText());
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  const status = result === "copied" ? "Copié" : result === "failed" ? "Copie impossible" : null;
  return (
    <Button
      variant={iconOnly ? "ghost" : "outline"}
      size={iconOnly ? "icon-sm" : "sm"}
      className={className}
      aria-label={iconOnly ? (status ?? label) : undefined}
      onClick={copy}
    >
      {result === "copied" ? <Check aria-hidden /> : <Copy aria-hidden />}
      {!iconOnly && <span aria-live="polite">{status ?? label}</span>}
    </Button>
  );
}

export function CopyMarkdownButton({ url }: { url: string }) {
  return (
    <CopyButton
      label="Copier en Markdown"
      getText={async () => {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.text();
      }}
    />
  );
}
