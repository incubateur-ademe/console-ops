"use client";

import { AnchorProvider, TOCItem, type TOCItemType } from "fumadocs-core/toc";

export function TableOfContents({ items }: { items: TOCItemType[] }) {
  return (
    <AnchorProvider toc={items}>
      <nav aria-labelledby="toc-title" className="sticky top-8 flex flex-col gap-2 text-sm">
        <p id="toc-title" className="font-medium">
          Sur cette page
        </p>
        {items.map((item) => (
          <TOCItem
            key={item.url}
            href={item.url}
            className="text-muted-foreground hover:text-foreground data-[active=true]:text-primary-text"
          >
            {item.title}
          </TOCItem>
        ))}
      </nav>
    </AnchorProvider>
  );
}
