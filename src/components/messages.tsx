import { CircleAlert } from "lucide-react";
import Link from "next/link";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty";
import type { ApiFailure } from "@/lib/api/client";
import { failureMessage } from "@/lib/labels";

export function EmptyMessage({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <Empty className="border border-dashed">
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        {children && <EmptyDescription>{children}</EmptyDescription>}
      </EmptyHeader>
    </Empty>
  );
}

export function FailureMessage({ failure, subject }: { failure: ApiFailure; subject?: string }) {
  const { title, hint } = failureMessage(failure.code);
  return (
    <Alert variant="destructive">
      <CircleAlert />
      <AlertTitle>{subject ? `${subject} : ${title.toLowerCase()}` : title}</AlertTitle>
      <AlertDescription>
        <p>{hint}</p>
        <p className="text-xs break-all">Identifiant : {failure.requestId}</p>
      </AlertDescription>
    </Alert>
  );
}

export function NoStartup() {
  return (
    <EmptyMessage title="Aucune startup">
      Demandez à être ajouté au groupe GitHub « admin » de votre startup.{" "}
      <Link href="/docs/access">Consultez les droits d'accès</Link>
    </EmptyMessage>
  );
}
