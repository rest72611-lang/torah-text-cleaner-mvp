import { TextSuggestion } from "../types";

const referenceWords = [
  "סימן",
  "סעיף",
  "פרק",
  "הלכה",
  "דף",
  "עמוד",
  "שו״ע",
  "שו\"ע",
  "רמב״ם",
  "רמב\"ם",
  "משנה ברורה",
  "סוטה",
  "ברכות",
  "שבת",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function detectLikelyReferences(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];

  for (const word of referenceWords) {
    const pattern = new RegExp(`([^\\n]{0,18}${escapeRegExp(word)}(?=\\s|[.,:;!?]|$)[^\\n]{0,28})`, "g");
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
      const original = match[1].trim();

      if (!original || original.length < word.length) {
        continue;
      }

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
