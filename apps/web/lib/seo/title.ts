/** Remove brand suffixes (e.g. "| Hidden Nepal", "— Hideout Nepal") — the root layout title template adds the brand once. */
export function stripBrand(title: string): string {
  return title
    .replace(/\s*[|—–-]\s*(Hidden Nepal|Hideout Nepal)\s*$/i, "")
    .replace(/\s*[|—–-]\s*(Hidden Nepal|Hideout Nepal)\s*$/i, "")
    .trim();
}
