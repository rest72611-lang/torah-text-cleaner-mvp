import { TextSuggestion } from "../types";

const referenceWords = [
  "סימן",
  "סי׳",
  "סי'",
  "סימ׳",
  "סעיף",
  "סעי׳",
  "סעי'",
  "ס׳",
  "בס׳",
  "פרק",
  "פ״א",
  "פ\"א",
  "פ״ב",
  "פ\"ב",
  "הלכה",
  "הל׳",
  "הל'",
  "דף",
  "עמוד",
  "עמ׳",
  "עמ'",
  "ס״ק",
  "ס\"ק",
  "ס״ס",
  "ס\"ס",
  "ה״ק",
  "ה\"ק",
  "עכ״פ",
  "עכ\"פ",
  "משא״כ",
  "משא\"כ",
  "ה״נ",
  "ה\"נ",
  "שו״ע",
  "שו\"ע",
  "שמו״ע",
  "שמו\"ע",
  "יו״כ",
  "יו\"כ",
  "כת״ר",
  "כת\"ר",
  "קיצור שו״ע",
  "קיצור השו״ע",
  "קיצור שו\"ע",
  "רמב״ם",
  "רמב\"ם",
  "רש״י",
  "רש\"י",
  "תוספות",
  "תוס׳",
  "תוס'",
  "רא״ש",
  "רא\"ש",
  "הרא״ש",
  "הרא\"ש",
  "ריטב״א",
  "ריטב\"א",
  "ר״ן",
  "ר\"ן",
  "הראשונים",
  "אחרונים",
  "הסמ״ע",
  "הסמ\"ע",
  "סמ״ע",
  "סמ\"ע",
  "היסת",
  "קנסות",
  "נהרבלאי",
  "כיסוי הדם",
  "מוקצה",
  "מוקנה",
  "משנה ברורה",
  "אורח חיים",
  "יורה דעה",
  "ברכות",
  "שבת",
  "סוטה",
  "עירובין",
  "פסחים",
  "קידושין",
  "מגילה",
  "סוכה",
  "ביצה",
  "נדה",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function hasSeenNearMatch(seen: Set<string>, value: string): boolean {
  for (const item of seen) {
    if (item.includes(value) || value.includes(item)) {
      return true;
    }
  }

  return false;
}

export function detectLikelyReferences(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];
  const seen = new Set<string>();
  const seenWords = new Set<string>();

  for (const word of referenceWords) {
    const pattern = new RegExp(`([^\\n]{0,18}${escapeRegExp(word)}(?=\\s|[.,:;!?)]|$)[^\\n]{0,32})`, "g");
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
      const original = match[1].trim();

      if (!original || original.length < word.length) {
        continue;
      }

      if (hasSeenNearMatch(seen, original)) {
        continue;
      }

      if (seenWords.has(word)) {
        continue;
      }

      seen.add(original);
      seenWords.add(word);

      suggestions.push({
        id: crypto.randomUUID(),
        type: "reference_structure",
        original,
        suggested: original,
        reason: "נראה שיש כאן מראה מקום או ראשי תיבות תורניים שכדאי לבדוק ולעצב בנפרד",
        confidence: 0.62,
      });
    }
  }

  return suggestions;
}
