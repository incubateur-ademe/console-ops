import { CircleAlert } from "lucide-react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { Echec as TypeEchec } from "@/lib/api/appel";
import { messageEchec } from "@/lib/libelles";

export function Vide({ titre, children }: { titre: string; children?: React.ReactNode }) {
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyTitle>{titre}</EmptyTitle>
        {children && <EmptyDescription>{children}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  );
}

export function Echec({ echec, quoi }: { echec: TypeEchec; quoi?: string }) {
  const { titre, suite } = messageEchec(echec.code);
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{quoi ? `${quoi} : ${titre.toLowerCase()}` : titre}</AlertTitle>
      <AlertDescription>
        <p>{suite}</p>
        <p className="text-xs break-all">Identifiant : {echec.requete}</p>
      </AlertDescription>
    </Alert>
  );
}

export function SansStartup() {
  return (
    <Vide titre="Aucune startup">
      Demandez à être ajouté au groupe GitHub « admin » de votre startup.
    </Vide>
  );
}
