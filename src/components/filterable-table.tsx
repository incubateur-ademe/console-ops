"use client";

import Link from "next/link";
import { useState } from "react";
import { EmptyMessage } from "@/components/messages";
import { ResponsiveCell, ResponsiveRow, ResponsiveTable } from "@/components/responsive-table";
import { StatusBadge } from "@/components/status-badge";
import { Input } from "@/components/ui/input";
import { filterItems } from "@/lib/filter";
import type { Status } from "@/lib/labels";

export type Cell = string | string[] | Status;
export type Row = { key: string; name: string; detail: string; href: string; cells: Cell[] };

const cellText = (cell: Cell) => (typeof cell === "string" ? cell : Array.isArray(cell) ? cell.join(", ") : cell.label);

type Props = { columns: string[]; rows: Row[]; filterLabel?: string; noMatch: string };

export function FilterableTable({ columns, rows, filterLabel, noMatch }: Props) {
  const [query, setQuery] = useState("");
  const visible = filterItems(rows, query, (row) => [row.name, row.detail, ...row.cells.map(cellText)]);

  return (
    <div className="flex flex-col gap-4">
      {filterLabel && (
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={filterLabel}
          aria-label={filterLabel}
          className="max-w-sm"
        />
      )}
      {visible.length === 0 ? (
        <EmptyMessage title={noMatch} />
      ) : (
        <ResponsiveTable columns={columns}>
          {visible.map((row) => (
            <ResponsiveRow key={row.key}>
              <ResponsiveCell>
                <Link href={row.href} className="font-medium underline-offset-4 hover:underline">
                  {row.name}
                </Link>
                <p className="text-muted-foreground text-xs">{row.detail}</p>
              </ResponsiveCell>
              {row.cells.map((cell, i) => (
                <ResponsiveCell
                  key={columns[i + 1]}
                  label={columns[i + 1]}
                  className={Array.isArray(cell) ? "min-w-64 whitespace-normal wrap-anywhere" : undefined}
                >
                  {typeof cell === "string" || Array.isArray(cell) ? cellText(cell) : <StatusBadge {...cell} />}
                </ResponsiveCell>
              ))}
            </ResponsiveRow>
          ))}
        </ResponsiveTable>
      )}
    </div>
  );
}
