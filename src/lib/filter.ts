const normalize = (text: string) =>
  text
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase();

export function filterItems<T>(items: T[], query: string, getTexts: (item: T) => string[]): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return items;
  return items.filter((item) => {
    const text = normalize(getTexts(item).join(" "));
    return words.every((word) => text.includes(word));
  });
}
