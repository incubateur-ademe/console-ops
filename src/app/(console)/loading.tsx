import { Skeleton } from "@/components/ui/skeleton";

export default function Chargement() {
  return (
    <div role="status" aria-label="Chargement" className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}
