/** Un segment mal encodé reste tel quel : la page affiche alors « introuvable ». */
export function segment(brut: string): string {
  try {
    return decodeURIComponent(brut);
  } catch {
    return brut;
  }
}
