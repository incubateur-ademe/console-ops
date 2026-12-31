import { LoaderCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export function PageLoading() {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 p-4 md:p-8">
      <Loading />
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function Loading() {
  return (
    <p role="status" className="text-muted-foreground flex h-8 items-center gap-2 text-sm">
      <LoaderCircle aria-hidden className="size-4 motion-safe:animate-spin" />
      Chargement
    </p>
  );
}
