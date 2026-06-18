export function normalizeHebrewQuotes(text: string): string {
  return text
    .replace(/[“”„]/g, "״")
    .replace(/[‘’‚]/g, "׳")
    .replace(/"/g, "״")
    .replace(/'/g, "׳")
    .replace(/\s+([.,:;!?])/g, "$1");
}
