export type SuggestionType =
  | "heading_split"
  | "suspicious_word"
  | "suspicious_marker"
  | "paragraph_split"
  | "footnote_split"
  | "reference_structure"
  | "technical_cleanup";

export type TextSuggestion = {
  id: string;
  type: SuggestionType;
  original: string;
  suggested: string;
  reason: string;
  confidence: number;
};

export type CleanTextResult = {
  rawText: string;
  cleanedText: string;
  suggestions: TextSuggestion[];
};
