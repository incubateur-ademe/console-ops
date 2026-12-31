"use client";

import { useRef } from "react";
import { CopyButton } from "@/components/copy-button";

export function CodeBlock({ children }: React.ComponentProps<"pre">) {
  const ref = useRef<HTMLPreElement>(null);
  return (
    <div className="bg-card flex items-start gap-1 rounded-lg border pr-2">
      <pre ref={ref} className="min-w-0 flex-1 overflow-x-auto p-4 text-sm">
        {children}
      </pre>
      <CopyButton iconOnly label="Copier le code" className="mt-2.5" getText={() => ref.current?.textContent ?? ""} />
    </div>
  );
}
