import { CleanTextResult, TextSuggestion } from "./types";
import { normalizeSpaces } from "./rules/normalizeSpaces";
import { normalizeHebrewQuotes } from "./rules/normalizeHebrewQuotes";
import { findLikelyHeadingSplits, splitLikelyHeadings } from "./rules/splitLikelyHeadings";
import { detectSuspiciousOcrWords } from "./rules/detectSuspiciousOcrWords";
import { detectFootnoteMarkers } from "./rules/detectFootnoteMarkers";
import { splitAfterMarkers } from "./rules/splitAfterMarkers";
import { splitBeforeParagraphOpenings, splitLongParagraphs } from "./rules/splitLongParagraphs";
import { detectLikelyReferences } from "./rules/detectLikelyReferences";
import { repairProtectedPhrases } from "./protectedPhrases";
import { isMeaningfulSuggestion } from "./suggestions";

function normalizePunctuation(text: string): string {
  return text
    .replace(/\s+([.,:;!?])/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .replace(/\[\s+/g, "[")
    .replace(/\s+\]/g, "]")
    .replace(/([,;:])(?=[^\s\n״])/g, "$1 ")
    .replace(/\. (?=״)/g, ".")
    .replace(/״\s*([.,:;!?])/g, "״$1");
}

function createHeadingSuggestions(text: string): TextSuggestion[] {
  return findLikelyHeadingSplits(text).map((item) => ({
    id: crypto.randomUUID(),
    type: "heading_split",
    original: item.original,
    suggested: item.suggested,
    reason: "נראה שכותרת קצרה נדבקה לתחילת פסקה",
    confidence: 0.86,
  }));
}

function createTechnicalCleanupSuggestion(rawText: string, cleanedText: string): TextSuggestion[] {
  if (rawText.trim() === cleanedText.trim()) {
    return [];
  }

  return [
    {
      id: crypto.randomUUID(),
      type: "technical_cleanup",
      original: "Raw sample formatting",
      suggested: "Normalized spacing, Hebrew quotes, punctuation, or paragraph structure",
      reason: "The cleaner changed technical formatting without proposing a doubtful text correction.",
      confidence: 0.95,
    },
  ];
}

function suggestParagraphSplit(paragraph: string): string | null {
  const trimmed = paragraph.trim();
  const candidates = [
    /\s+(ואם|וכן|אמנם|והנה|ועיין|וכבר|אבל|אלא|נמצא|ולפי זה|ועל כן)\s+/g,
    /([.:;])\s+(?=[\u0590-\u05ff])/g,
  ];
  const midpoint = Math.floor(trimmed.length / 2);
  let bestIndex = -1;
  let bestDistance = Number.POSITIVE_INFINITY;

  for (const pattern of candidates) {
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(trimmed)) !== null) {
      const index = match.index + (match[0].match(/^\s+/)?.[0].length ?? 0);

      if (index < 40 || trimmed.length - index < 40) {
        continue;
      }

      const distance = Math.abs(index - midpoint);

      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }
  }

  if (bestIndex < 0) {
    const before = trimmed.slice(0, midpoint);
    const after = trimmed.slice(midpoint);
    const beforeBreak = before.lastIndexOf(" ");
    const afterBreak = after.indexOf(" ");
    const fallbackIndex =
      beforeBreak >= 40 ? beforeBreak : afterBreak >= 0 && midpoint + afterBreak < trimmed.length - 40 ? midpoint + afterBreak : -1;

    if (fallbackIndex < 0) {
      return null;
    }

    bestIndex = fallbackIndex;
  }

  return `${trimmed.slice(0, bestIndex).trim()}\n\n${trimmed.slice(bestIndex).trim()}`;
}

function createParagraphReviewSuggestions(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];

  for (const paragraph of text.split(/\n{2,}/)) {
    if (paragraph.trim().split(/\s+/).length < 70) {
      continue;
    }

    const original = paragraph.trim();
    const suggested = suggestParagraphSplit(original);

    if (!suggested) {
      continue;
    }

    suggestions.push({
      id: crypto.randomUUID(),
      type: "paragraph_split",
      original,
      suggested,
      reason: "פסקה עברית ארוכה מאוד עדיין נראית צפופה; כדאי לבדוק אם יש מקום לפיצול נוסף",
      confidence: 0.42,
    });

    if (suggestions.length >= 2) {
      break;
    }
  }

  return suggestions;
}

export function cleanText(rawText: string): CleanTextResult {
  let cleanedText = rawText;

  cleanedText = normalizeSpaces(cleanedText);
  cleanedText = normalizeHebrewQuotes(cleanedText);
  cleanedText = normalizePunctuation(cleanedText);
  cleanedText = splitAfterMarkers(cleanedText);

  const headingSuggestions = createHeadingSuggestions(cleanedText);

  cleanedText = splitLikelyHeadings(cleanedText);
  cleanedText = splitBeforeParagraphOpenings(cleanedText);
  cleanedText = splitLongParagraphs(cleanedText);
  cleanedText = repairProtectedPhrases(cleanedText);
  cleanedText = normalizeSpaces(cleanedText);

  const reviewSuggestions: TextSuggestion[] = [
    ...headingSuggestions,
    ...createParagraphReviewSuggestions(cleanedText),
    ...detectSuspiciousOcrWords(cleanedText),
    ...detectFootnoteMarkers(cleanedText),
    ...detectLikelyReferences(cleanedText),
  ].filter((suggestion) =>
    isMeaningfulSuggestion(suggestion.original, suggestion.suggested, suggestion.reason, suggestion.type),
  );
  const suggestions =
    reviewSuggestions.length > 0 ? reviewSuggestions : createTechnicalCleanupSuggestion(rawText, cleanedText);

  return {
    rawText,
    cleanedText,
    suggestions,
  };
}
