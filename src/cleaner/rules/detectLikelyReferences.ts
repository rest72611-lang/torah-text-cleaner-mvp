import { TextSuggestion } from "../types";

const referenceWords = [
  "סימן",
  "סי׳",
  "סי'",
  "סימ׳",
  "סעיף",
  "סעי׳",
  "סעי'",
  "סיע״ת",
  "סיע\"ת",
  "ס׳",
  "בס׳",
  "בספר",
  "ספר",
  "תשובות",
  "כרם שם טוב",
  "ת״ב",
  "ת\"ב",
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
  "י״א",
  "י\"א",
  "ר״ח",
  "ר\"ח",
  "ביהמ״ק",
  "ביהמ\"ק",
  "אי״צ",
  "אי\"צ",
  "רמ״א",
  "רמ\"א",
  "צ״ן",
  "צ\"ן",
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
  "פוסקים",
  "תפלה",
  "תפילה",
  "מנחה",
  "הלכות",
  "המחבר",
  "הערות",
  "הסכמה",
  "הקדמה",
  "משנ״ב",
  "משנ\"ב",
  "מ״ב",
  "מ\"ב",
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

const halachicTerms = [
  "נבילה",
  "איסור הנאה",
  "מוסיף",
  "גיד",
  "בשר",
];

const strongReferenceMarkers = [
  "שו״ע",
  "שו\"ע",
  "רמ״א",
  "רמ\"א",
  "ס״ק",
  "ס\"ק",
  "סי׳",
  "סי'",
  "יו״כ",
  "יו\"כ",
  "רמח״ל",
  "רמח\"ל",
  "רמב״ם",
  "רמב\"ם",
];

const indexedReferencePattern =
  /(^|\s)[ובכמשל]?(סי׳|סי'|סעיף|ס״ק|ס"ק|דף)\s+(?:\d{1,4}|[\u0590-\u05ff]{1,2}|[\u0590-\u05ff]+[״׳'][\u0590-\u05ff״׳']*)(?=\s|[.,:;!?)]|$)/;

const amudReferencePattern = /(^|\s)[ובכמשל]?(ע״א|ע"א|ע״ב|ע"ב)(?=\s|[.,:;!?)]|$)/;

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

function findConcreteReferenceMarker(text: string): string | null {
  const indexedMatch = text.match(indexedReferencePattern);

  if (indexedMatch) {
    return indexedMatch[2];
  }

  const amudMatch = text.match(amudReferencePattern);

  if (amudMatch) {
    return amudMatch[2];
  }

  for (const marker of strongReferenceMarkers) {
    const pattern = new RegExp(`(^|\\s)[ובכמשל]?${escapeRegExp(marker)}(?=\\s|[.,:;!?)]|$)`);
    if (pattern.test(text)) {
      return marker;
    }
  }

  return null;
}

export function detectLikelyReferences(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];
  const seen = new Set<string>();
  const seenWords = new Set<string>();

  const contextualReferencePatterns = [
    /([^.\n]{0,24}(?:שו״ע|שו"ע|רמב״ם|רמב"ם|משנה ברורה|סמ״ע|סמ"ע)\s+שם[^.\n]{0,24})/g,
    /([^.\n]{0,24}שם\s+(?:סי׳|סי'|סימן|ס״ק|ס"ק|דף|עמ׳|עמ')[^.\n]{0,24})/g,
  ];

  for (const pattern of contextualReferencePatterns) {
    let contextualMatch: RegExpExecArray | null;

    while ((contextualMatch = pattern.exec(text)) !== null) {
      const original = contextualMatch[1].trim();
      const marker = findConcreteReferenceMarker(original);

      if (!original || !marker || hasSeenNearMatch(seen, original)) {
        continue;
      }

      seen.add(original);

      suggestions.push({
        id: crypto.randomUUID(),
        type: "reference_structure",
        original,
        suggested: original,
        reason: `Detected possible acronym/reference: ${marker}`,
        confidence: 0.6,
      });
    }
  }

  for (const term of halachicTerms) {
    const pattern = new RegExp(`(^|\\s)(?:[ובכמשל])?(${escapeRegExp(term)})(?=\\s|[.,:;!?)]|$)`, "g");
    let termMatch: RegExpExecArray | null;

    while ((termMatch = pattern.exec(text)) !== null) {
      const original = termMatch[2].trim();
      const marker = findConcreteReferenceMarker(original);

      if (!marker) {
        continue;
      }

      if (seenWords.has(term)) {
        continue;
      }

      seenWords.add(term);

      suggestions.push({
        id: crypto.randomUUID(),
        type: "reference_structure",
        original,
        suggested: original,
        reason: `Detected possible acronym/reference: ${marker}`,
        confidence: 0.58,
      });
    }
  }

  for (const word of referenceWords) {
    const pattern = new RegExp(`([^\\n]{0,18}${escapeRegExp(word)}(?=\\s|[.,:;!?)]|$)[^\\n]{0,32})`, "g");
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
      const original = match[1].trim().replace(/^[\u0590-\u05ff]\s+/, "");
      const marker = findConcreteReferenceMarker(original);

      if (!original || original.length < word.length) {
        continue;
      }

      if (!marker) {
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
        reason: `Detected possible acronym/reference: ${marker}`,
        confidence: 0.62,
      });
    }
  }

  return suggestions;
}
