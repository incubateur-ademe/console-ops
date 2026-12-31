import { notFound, redirect } from "next/navigation";
import { getDocsGroups } from "@/lib/docs";

export default function DocsPage() {
  const first = getDocsGroups()[0]?.pages[0];
  if (!first) notFound();
  redirect(first.url);
}
