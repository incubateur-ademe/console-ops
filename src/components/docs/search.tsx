"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useFetchSearch } from "fumadocs-core/search/client/fetch";
import { Search } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useSidebar } from "@/components/ui/sidebar";

export function DocsSearch() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== "k" || !(event.metaKey || event.ctrlKey)) return;
      event.preventDefault();
      setOpen((current) => !current);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger render={<Button variant="outline" className="text-muted-foreground w-full justify-start" />}>
        <Search aria-hidden />
        Rechercher
        <kbd className="ml-auto text-xs">⌘K</kbd>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
        <Dialog.Popup className="bg-popover text-popover-foreground fixed inset-x-4 top-[10vh] z-50 mx-auto flex max-h-[70vh] max-w-xl flex-col gap-3 rounded-xl border p-3 shadow-lg">
          <Dialog.Title className="sr-only">Rechercher dans la documentation</Dialog.Title>
          <SearchForm onSelect={() => setOpen(false)} />
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function SearchForm({ onSelect }: { onSelect: () => void }) {
  const router = useRouter();
  const { setOpenMobile } = useSidebar();
  const { search, onSearchChange, isLoading, data, error } = useFetchSearch();
  const [position, setPosition] = useState(0);
  const results = search && data ? data.items.flatMap((item) => ("rows" in item ? item.rows : [item])) : [];

  function close() {
    setOpenMobile(false);
    onSelect();
  }

  function onKeyDown(event: React.KeyboardEvent) {
    if (results.length === 0) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setPosition((position + step + results.length) % results.length);
    }
    const selected = results[position];
    if (event.key === "Enter" && selected) {
      event.preventDefault();
      router.push(selected.url);
      close();
    }
  }

  return (
    <>
      <Input
        role="combobox"
        aria-label="Rechercher dans la documentation"
        aria-expanded={results.length > 0}
        aria-controls="docs-results"
        aria-activedescendant={results.length > 0 ? `docs-result-${position}` : undefined}
        autoComplete="off"
        placeholder="Rechercher"
        value={search}
        onChange={(event) => {
          setPosition(0);
          onSearchChange(event.target.value);
        }}
        onKeyDown={onKeyDown}
      />
      <p role="status" className="text-muted-foreground px-2 text-sm empty:hidden">
        {error
          ? "Recherche indisponible. Réessayez dans un instant."
          : search && data && !isLoading && results.length === 0
            ? "Aucun résultat. Essayez un autre mot."
            : null}
      </p>
      <div id="docs-results" role="listbox" aria-label="Résultats" className="overflow-y-auto empty:hidden">
        {results.map((result, index) => (
          <Link
            key={result.id}
            href={result.url}
            id={`docs-result-${index}`}
            role="option"
            tabIndex={-1}
            aria-selected={index === position}
            className="aria-selected:bg-accent block rounded-md px-3 py-2 text-sm"
            onMouseMove={() => setPosition(index)}
            onClick={close}
          >
            {result.type !== "page" && result.breadcrumbs && (
              <span className="text-muted-foreground block text-xs">{result.breadcrumbs.join(", ")}</span>
            )}
            {plainText(result.content)}
          </Link>
        ))}
      </div>
    </>
  );
}

function plainText(content: string): string {
  return content.replace(/<\/?mark>|[`*]/g, "");
}
