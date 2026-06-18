import { TextSuggestion } from "../types";

export function detectFootnoteMarkers(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];
  const numberPattern = /([\u0590-\u05ff]{2,})(\d{1,3})(?=\s|$|[.,:;!?])/g;
  const caretPattern = /\s?\^\s?/g;

  let numberMatch: RegExpExecArray | null;

  while ((numberMatch = numberPattern.exec(text)) !== null) {
    const original = numberMatch[0];
    const word = numberMatch[1];
    const number = numberMatch[2];

    suggestions.push({
      id: crypto.randomUUID(),
      type: "footnote_split",
      original,
      suggested: `${word} ${number}`,
      reason: "ייתכן שמספר הערת שוליים נדבק למילה",
      confidence: 0.55,
    });
  }

  let caretMatch: RegExpExecArray | null;

  while ((caretMatch = caretPattern.exec(text)) !== null) {
    const original = caretMatch[0];

    suggestions.push({
      id: crypto.randomUUID(),
      type: "footnote_split",
      original,
      suggested: " ^ ",
      reason: "נמצא סימון ^ שנראה כמו הערת שוליים או סימן OCR; כדאי לבדוק את מיקומו",
      confidence: 0.5,
    });
  }

  return suggestions;
}
