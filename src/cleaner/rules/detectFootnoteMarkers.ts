import { TextSuggestion } from "../types";
import { isMeaningfulSuggestion } from "../suggestions";

export function detectFootnoteMarkers(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];
  const numberPattern = /([\u0590-\u05ff]{2,})(\d{1,3})(?=\s|$|[.,:;!?])/g;
  const gluedMarkerPattern = /([\u0590-\u05ff]{2,})([\^*])(?=\s|$|[.,:;!?])/g;
  const spacedCaretPattern = /\s+\^\s+/g;
  const bracketedMarkerPattern = /(\[(?:\d{1,3}|[א-ת]{1,3})\]|\([א-ת]{1,3}\))\s+([\u0590-\u05ff][^\n]{6,80})/g;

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

  let gluedMatch: RegExpExecArray | null;

  while ((gluedMatch = gluedMarkerPattern.exec(text)) !== null) {
    const original = gluedMatch[0];
    const word = gluedMatch[1];
    const marker = gluedMatch[2];
    const suggested = `${word} ${marker}`;

    suggestions.push({
      id: crypto.randomUUID(),
      type: "footnote_split",
      original,
      suggested,
      reason: "ייתכן שסימון הערת שוליים נדבק למילה",
      confidence: 0.52,
    });
  }

  let spacedCaretMatch: RegExpExecArray | null;
  let spacedCaretCount = 0;

  while ((spacedCaretMatch = spacedCaretPattern.exec(text)) !== null && spacedCaretCount < 2) {
    const markerStart = spacedCaretMatch.index;
    const markerEnd = markerStart + spacedCaretMatch[0].length;
    const before = text
      .slice(Math.max(0, markerStart - 36), markerStart)
      .replace(/\s+$/g, "")
      .trimStart()
      .replace(/^\S+\s+/, "");
    const afterWindow = text.slice(markerEnd, markerEnd + 48);
    const after = afterWindow
      .replace(/^\s+/g, "")
      .trimEnd()
      .replace(markerEnd + 48 < text.length && /\S/.test(text[markerEnd + 48] ?? "") ? /\s+\S*$/g : /$^/, "");

    if (!/[\u0590-\u05ff]$/.test(before) || !/^[\u0590-\u05ff]/.test(after)) {
      continue;
    }

    const original = `${before} ^ ${after}`;
    const suggested = `${before} ^\n${after}`;

    if (original === suggested) {
      continue;
    }

    spacedCaretCount += 1;
    suggestions.push({
      id: crypto.randomUUID(),
      type: "footnote_split",
      original,
      suggested,
      reason: "Possible footnote marker with nearby text; split the following note onto its own line",
      confidence: 0.48,
    });
  }

  let bracketedMatch: RegExpExecArray | null;

  while ((bracketedMatch = bracketedMarkerPattern.exec(text)) !== null) {
    const marker = bracketedMatch[1];
    const followingText = bracketedMatch[2].trim();
    const original = `${marker} ${followingText}`;
    const suggested = `${marker}\n${followingText}`;

    suggestions.push({
      id: crypto.randomUUID(),
      type: "footnote_split",
      original,
      suggested,
      reason: "נמצא סימון הערת שוליים בסוגריים שכדאי לבדוק את מיקומו",
      confidence: 0.48,
    });
  }

  return suggestions.filter((suggestion) =>
    isMeaningfulSuggestion(suggestion.original, suggestion.suggested, suggestion.reason, suggestion.type),
  );
}
