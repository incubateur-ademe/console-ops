const normaliser = (s: string) =>
  s
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function filtrer<T>(items: T[], saisie: string, textes: (item: T) => string[]): T[] {
  const mots = normaliser(saisie).split(/\s+/).filter(Boolean);
  if (mots.length === 0) return items;
  return items.filter((item) => {
    const texte = normaliser(textes(item).join(" "));
    return mots.every((mot) => texte.includes(mot));
  });
}
