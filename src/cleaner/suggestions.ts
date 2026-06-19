import { SuggestionType } from "./types";

const standaloneSymbolPattern = /^[\s^*.\-–—_()[\]{}]+$/;
const hebrewPattern = /[\u0590-\u05ff]/;
const hebrewSectionMarkerPattern = /^[\s([{]*[\u05d0-\u05ea]\s*(?:[׳'״"]|\.)[\s)\]}:;,-]*$/;

const warningSuggestionTypes: SuggestionType[] = [
  "suspicious_word",
  "suspicious_marker",
  "reference_structure",
  "paragraph_split",
];

export function isStandaloneSymbol(text: string): boolean {
  return standaloneSymbolPattern.test(text.trim());
}

export function containsHebrew(text: string): boolean {
  return hebrewPattern.test(text);
}

export function isHebrewSectionMarker(text: string): boolean {
  return hebrewSectionMarkerPattern.test(text.trim());
}

export function isMeaningfulSuggestion(
  original: string,
  suggested: string,
  reason = "",
  type?: SuggestionType,
): boolean {
  const cleanOriginal = original.trim();
  const cleanSuggested = suggested.trim();

  if (cleanOriginal.length < 2) {
    return false;
  }

  if (isStandaloneSymbol(cleanOriginal)) {
    return false;
  }

  if (cleanOriginal !== cleanSuggested) {
    return true;
  }

  if (!containsHebrew(cleanOriginal)) {
    return false;
  }

  return Boolean(type && warningSuggestionTypes.includes(type) && reason.trim().length > 0);
}
