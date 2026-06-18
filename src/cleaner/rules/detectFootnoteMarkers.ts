import { TextSuggestion } from "../types";

export function detectFootnoteMarkers(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];
  const pattern = /([\u0590-\u05ff]{2,})(\d{1,3})(?=\s|$|[.,:;!?])/g;

  let match: RegExpExecArray | null;

  while ((match = pattern.exec(text)) !== null) {
    const original = match[0];
    const word = match[1];
    const number = match[2];

    suggestions.push({
      id: crypto.randomUUID(),
      type: "footnote_split",
      original,
      suggested: `${word} ${number}`,
      reason: "ייתכן שמספר הערת שוליים נדבק למילה",
      confidence: 0.55,
    });
  }

  return suggestions;
}
