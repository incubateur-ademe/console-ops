import { Badge } from "@/components/ui/badge";
import type { Etat as TypeEtat, Ton } from "@/lib/libelles";
import { cn } from "@/lib/utils";

const POINT: Record<Ton, string> = {
  ok: "bg-ok",
  attention: "bg-warn",
  erreur: "bg-destructive",
  neutre: "bg-muted-foreground",
};

export function Etat({ libelle, ton }: TypeEtat) {
  return (
    <Badge variant="outline">
      <span aria-hidden className={cn("size-1.5 rounded-full", POINT[ton])} />
      {libelle}
    </Badge>
  );
}
