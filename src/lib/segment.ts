/** A malformed segment is kept as is, so the page answers "not found" instead of crashing. */
export function decodeSegment(raw: string): string {
  try {
    return decodeURIComponent(raw);
  } catch {
    return raw;
  }
}
