import { CleanTextResult, TextSuggestion } from "./types";
import { normalizeSpaces } from "./rules/normalizeSpaces";
import { normalizeHebrewQuotes } from "./rules/normalizeHebrewQuotes";
import { findLikelyHeadingSplits, splitLikelyHeadings } from "./rules/splitLikelyHeadings";
import { detectSuspiciousOcrWords } from "./rules/detectSuspiciousOcrWords";
import { detectFootnoteMarkers } from "./rules/detectFootnoteMarkers";
import { splitAfterMarkers } from "./rules/splitAfterMarkers";
import { splitBeforeParagraphOpenings, splitLongParagraphs } from "./rules/splitLongParagraphs";
import { detectLikelyReferences } from "./rules/detectLikelyReferences";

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

export function cleanText(rawText: string): CleanTextResult {
  let cleanedText = rawText;

  cleanedText = normalizeSpaces(cleanedText);
  cleanedText = normalizeHebrewQuotes(cleanedText);
  cleanedText = splitAfterMarkers(cleanedText);

  const headingSuggestions = createHeadingSuggestions(cleanedText);

  cleanedText = splitLikelyHeadings(cleanedText);
  cleanedText = splitBeforeParagraphOpenings(cleanedText);
  cleanedText = splitLongParagraphs(cleanedText);
  cleanedText = normalizeSpaces(cleanedText);

  const suggestions: TextSuggestion[] = [
    ...headingSuggestions,
    ...detectSuspiciousOcrWords(cleanedText),
    ...detectFootnoteMarkers(cleanedText),
    ...detectLikelyReferences(cleanedText),
  ];

  return {
    rawText,
    cleanedText,
    suggestions,
  };
}
