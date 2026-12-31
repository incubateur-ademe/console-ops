import { Badge } from "@/components/ui/badge";
import type { Status, Tone } from "@/lib/labels";
import { cn } from "@/lib/utils";

const DOT: Record<Tone, string> = {
  ok: "bg-ok",
  warning: "bg-warn",
  error: "bg-destructive",
  neutral: "bg-muted-foreground",
};

export function StatusBadge({ label, tone }: Status) {
  return (
    <Badge variant="outline">
      <span aria-hidden className={cn("size-1.5 rounded-full", DOT[tone])} />
      {label}
    </Badge>
  );
}
