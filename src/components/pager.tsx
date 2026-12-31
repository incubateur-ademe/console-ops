import { ButtonLink } from "@/components/button-link";

type Props = { label: string; href: string; cursor?: string; nextCursor: string | null };

export function Pager({ label, href, cursor, nextCursor }: Props) {
  if (!cursor && !nextCursor) return null;
  return (
    <nav aria-label={label} className="flex flex-wrap gap-2">
      {cursor && <ButtonLink href={href}>Revenir aux plus récentes</ButtonLink>}
      {nextCursor && (
        <ButtonLink href={`${href}?cursor=${encodeURIComponent(nextCursor)}`}>Afficher les plus anciennes</ButtonLink>
      )}
    </nav>
  );
}
