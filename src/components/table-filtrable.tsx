"use client";

import Link from "next/link";
import { useState } from "react";
import { Etat } from "@/components/etat";
import { Vide } from "@/components/messages";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { filtrer } from "@/lib/filtre";
import type { Etat as TypeEtat } from "@/lib/libelles";

export type Cellule = string | TypeEtat;
export type Ligne = { cle: string; nom: string; precision: string; href: string; cellules: Cellule[] };

type Props = { colonnes: string[]; lignes: Ligne[]; filtre?: string; aucun: string };

export function TableFiltrable({ colonnes, lignes, filtre, aucun }: Props) {
  const [saisie, setSaisie] = useState("");
  const visibles = filtrer(lignes, saisie, (l) => [
    l.nom,
    l.precision,
    ...l.cellules.map((c) => (typeof c === "string" ? c : c.libelle)),
  ]);

  return (
    <div className="flex flex-col gap-4">
      {filtre && (
        <Input
          type="search"
          value={saisie}
          onChange={(e) => setSaisie(e.target.value)}
          placeholder={filtre}
          aria-label={filtre}
          className="max-w-sm"
        />
      )}
      {visibles.length === 0 ? (
        <Vide titre={aucun} />
      ) : (
        <div className="overflow-hidden rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                {colonnes.map((c) => (
                  <TableHead key={c}>{c}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibles.map((l) => (
                <TableRow key={l.cle}>
                  <TableCell>
                    <Link href={l.href} className="font-medium underline-offset-4 hover:underline">
                      {l.nom}
                    </Link>
                    <p className="text-muted-foreground text-xs">{l.precision}</p>
                  </TableCell>
                  {l.cellules.map((c, i) => (
                    <TableCell key={colonnes[i + 1]}>{typeof c === "string" ? c : <Etat {...c} />}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
