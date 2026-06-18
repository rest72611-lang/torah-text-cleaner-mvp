import { TextSuggestion } from "../types";

const referenceWords = [
  "סימן",
  "סעיף",
  "פרק",
  "הלכה",
  "דף",
  "עמוד",
  "ס״ק",
  "ס\"ק",
  "שו״ע",
  "שו\"ע",
  "רמב״ם",
  "רמב\"ם",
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

  for (const word of referenceWords) {
    const pattern = new RegExp(`([^\\n]{0,18}${escapeRegExp(word)}(?=\\s|[.,:;!?]|$)[^\\n]{0,32})`, "g");
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
      const original = match[1].trim();

      if (!original || original.length < word.length) {
        continue;
      }

      if (hasSeenNearMatch(seen, original)) {
        continue;
      }

      seen.add(original);

      suggestions.push({
        id: crypto.randomUUID(),
        type: "reference_structure",
        original,
        suggested: original,
        reason: "נראה שיש כאן מראה מקום שכדאי לבדוק ולעצב בנפרד",
        confidence: 0.62,
      });
    }
  }

  return suggestions;
}
