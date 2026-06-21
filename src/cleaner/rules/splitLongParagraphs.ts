const leadingVavOpenings = [
  "וראיתי",
  "והנה",
  "ואמנם",
  "ולפי זה",
  "ולפי״ז",
  "ולפ״ז",
  "ועל פי זה",
  "ועל כן",
  "וכן נראה",
  "וכן מצינו",
  "וכן לרעייתי",
  "וכן לכל",
  "ואם עבר",
  "וכבר כתבו",
  "ועוד יש",
  "ועוד",
  "ואולם",
  "וביאור הדבר",
  "ומכל מקום",
  "ובזה",
  "והטעם",
  "ובאמת",
  "ולכאורה",
  "וקשה",
  "ויש לומר",
  "ולענין",
  "ונראה",
  "ועיין",
  "ופירש רש״י",
  "ורש״י",
  "ובתוספות",
  "והקשו",
  "ויהי רצון",
  "וכאן המקום",
];

const guardedLeadingVavOpenings = [
  "ואם",
  "וכן",
  "וביציאתו",
];

const gluedLeadingVavOpenings = [
  "וכאן המקום",
];

const spacedOpenings = [
  "הנה כתבתי",
  "הנה כתב",
  "כתב בספר",
  "כתב בס׳",
  "אמנם",
  "אבל",
  "אלא",
  "במקום שאסור",
  "במקום שמותר",
  "הגדולה",
  "נמצא",
  "מכל מקום",
  "עוד יש",
  "מעתה",
  "תדע",
  "דלרבא",
];

const guardedSpacedOpenings = [
  "אסור",
  "כתב",
  "מבואר",
  "בכניסתו",
  "אחר",
  "קודם",
];

const guardedHaskamaOpenings = [
  "שמחתי מאוד",
  "להשיב",
  "את ספר",
  "המחבר",
  "הרב",
  "והם הגיעו",
  "לעבור על הספר",
  "במשך הרב",
  "לקרוא את",
  "ההערות",
  "והמאירות",
  "ועוד חזון",
  "יישר חילך",
];

const sectionContentOpenings = [
  "דין",
  "כתב",
  "מבואר",
  "דלרבא",
  "אסור",
  "מותר",
  "ואם",
  "וכן",
  "אבל",
  "אמנם",
  "והנה",
  "ועיין",
  "אחר",
  "קודם",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitReplacement(previous: string, opening: string): string {
  const trimmedPrevious = previous.trim();
  const endsWithConnector = /(?:מאת|במשך|אל|על|את|של)$/.test(trimmedPrevious);
  const separator = /[.!?:;׃^]$/.test(previous) || endsWithConnector ? "" : ".";
  return `${previous}${separator}\n\n${opening}`;
}

function currentSegmentBefore(text: string, offset: number): string {
  const before = text.slice(0, offset + 1);
  const lastBreak = before.lastIndexOf("\n\n");
  return before.slice(lastBreak + 2).trim();
}

function isLongEnoughForGuardedSplit(segment: string): boolean {
  const words = segment.split(/\s+/).filter(Boolean);
  return segment.length >= 45 || words.length >= 7;
}

function guardedSplitReplacement(
  match: string,
  previous: string,
  opening: string,
  offset: number,
  fullText: string,
): string {
  const segment = currentSegmentBefore(fullText, offset);

  if (!isLongEnoughForGuardedSplit(segment)) {
    return match;
  }

  return splitReplacement(previous, opening);
}

function haskamaSplitReplacement(
  match: string,
  previous: string,
  opening: string,
  offset: number,
  fullText: string,
): string {
  const segment = currentSegmentBefore(fullText, offset);
  const words = segment.split(/\s+/).filter(Boolean);

  if (segment.length < 24 && words.length < 3) {
    return match;
  }

  const separator = /[.!?:;׃^]$/.test(previous) || /(?:מאת|במשך|אל|על|את|של)$/.test(segment) ? "" : ".";
  return `${previous}${separator}\n\n${opening}`;
}

function splitAfterOpeningSourcePhrase(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => {
      const trimmed = paragraph.trim();

      const divineHelpMatch = trimmed.match(/^(בס״ד)\s+(.{35,})$/);

      if (divineHelpMatch) {
        return `${divineHelpMatch[1]}.\n\n${divineHelpMatch[2]}`;
      }

      const openingLineMatch = trimmed.match(
        /^((?:(?:בס״ד|סיע״ת)\s+)?(?:סימן|סי׳|סי'|סעיף|תפלה|תפילה|מנחה|הסכמה|הקדמה)(?:\s+[\u0590-\u05ff״׳"']{1,8})?(?:\s+(?:סימן|סי׳|סי'|סעיף|תפלה|תפילה|מנחה|הסכמה|הקדמה)(?:\s+[\u0590-\u05ff״׳"']{1,8})?){0,3})\s+(.{35,})$/,
      );

      if (openingLineMatch) {
        return `${openingLineMatch[1]}.\n\n${openingLineMatch[2]}`;
      }

      const sectionMatch = trimmed.match(
        /^(.{3,45}\s+(?:סעיף|סי׳|סי'|סימן)\s+[\u0590-\u05ff״׳"']{1,6})\s+(.{30,})$/,
      );

      if (sectionMatch) {
        return `${sectionMatch[1]}.\n\n${sectionMatch[2]}`;
      }

      const match = trimmed.match(
        /^((?:כתב\s+)?(?:בספר|בס׳|בס'|בשו״ת|בשו"ת|מובא\s+ב)[^\n]{10,110}?(?:סי׳|סי'|סימן|ת״ב|ת"ב|שם|עמ׳|עמ'|דף|פרק|הל׳|הל'))\s+(.{35,})$/,
      );

      if (!match) {
        return paragraph;
      }

      return `${match[1]}.\n\n${match[2]}`;
    })
    .join("\n\n");
}

function splitSectionMarkers(text: string): string {
  return text
    .replace(/([^\n])\s+([אבגדה])\.\s+(?=[\u0590-\u05ff])/g, "$1\n\n$2.\n\n")
    .replace(/([^\n])\s+([אבגדה])\s+(?=[\u0590-\u05ff][^\n]{30,})/g, "$1\n\n$2.\n\n");
}

function shouldAttachSectionMarker(nextParagraph: string): boolean {
  const trimmed = nextParagraph.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);

  if (!trimmed) {
    return false;
  }

  if (trimmed.length <= 130 || words.length <= 16) {
    return true;
  }

  return sectionContentOpenings.some((opening) => trimmed.startsWith(`${opening} `));
}

function attachShortSectionMarkerBodies(text: string): string {
  return text.replace(
    /(^|\n\n)([אבגדה]\.)\n\n([^\n][\s\S]*?)(?=\n\n|$)/g,
    (match: string, prefix: string, marker: string, nextParagraph: string) => {
      if (!shouldAttachSectionMarker(nextParagraph)) {
        return match;
      }

      return `${prefix}${marker} ${nextParagraph.trim()}`;
    },
  );
}

function isSingleHebrewLetterParagraph(paragraph: string): boolean {
  return /^[\u05d0-\u05ea]$/.test(paragraph.trim());
}

function isStandaloneHebrewMarkerParagraph(paragraph: string): boolean {
  return /^[\u05d0-\u05ea]\.$/.test(paragraph.trim());
}

function isAllowedSectionMarker(paragraph: string): boolean {
  return /^[\u05d0-\u05d3]\.$/.test(paragraph.trim());
}

function hasMeaningfulMarkerBody(paragraph: string): boolean {
  const trimmed = paragraph.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  return trimmed.length >= 8 || words.length >= 2;
}

function preventUnsafeStandaloneLetterParagraphs(text: string): string {
  const paragraphs = text.split(/\n{2,}/);
  const safeParagraphs: string[] = [];

  for (let index = 0; index < paragraphs.length; index += 1) {
    const paragraph = paragraphs[index].trim();
    const nextParagraph = paragraphs[index + 1]?.trim() ?? "";

    if (!paragraph) {
      continue;
    }

    if (isSingleHebrewLetterParagraph(paragraph)) {
      if (safeParagraphs.length > 0) {
        safeParagraphs[safeParagraphs.length - 1] = `${safeParagraphs[safeParagraphs.length - 1]} ${paragraph}`;
      } else if (nextParagraph) {
        safeParagraphs.push(`${paragraph} ${nextParagraph}`);
        index += 1;
      } else {
        safeParagraphs.push(paragraph);
      }

      continue;
    }

    if (isStandaloneHebrewMarkerParagraph(paragraph)) {
      if (isAllowedSectionMarker(paragraph) && hasMeaningfulMarkerBody(nextParagraph)) {
        safeParagraphs.push(`${paragraph} ${nextParagraph}`);
        index += 1;
      } else if (safeParagraphs.length > 0) {
        safeParagraphs[safeParagraphs.length - 1] = `${safeParagraphs[safeParagraphs.length - 1]} ${paragraph}`;
      } else if (nextParagraph) {
        safeParagraphs.push(`${paragraph} ${nextParagraph}`);
        index += 1;
      } else {
        safeParagraphs.push(paragraph);
      }

      continue;
    }

    safeParagraphs.push(paragraph);
  }

  return safeParagraphs.join("\n\n");
}

export function splitBeforeParagraphOpenings(text: string): string {
  let result = text;

  result = splitAfterOpeningSourcePhrase(result);

  result = splitSectionMarkers(result);

  for (const opening of gluedLeadingVavOpenings) {
    const pattern = new RegExp(`([^\\n])\\s*(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, (_match, previous: string, matchedOpening: string) =>
      splitReplacement(previous, matchedOpening),
    );
  }

  for (const opening of leadingVavOpenings) {
    const pattern = new RegExp(`([^\\n])\\s+(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, (_match, previous: string, matchedOpening: string) =>
      splitReplacement(previous, matchedOpening),
    );
  }

  for (const opening of guardedLeadingVavOpenings) {
    const pattern = new RegExp(`([^\\n])\\s+(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, guardedSplitReplacement);
  }

  for (const opening of spacedOpenings) {
    const pattern = new RegExp(`([^\\n])\\s+(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, (_match, previous: string, matchedOpening: string) =>
      splitReplacement(previous, matchedOpening),
    );
  }

  for (const opening of guardedSpacedOpenings) {
    const pattern = new RegExp(`([^\\n])\\s+(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, guardedSplitReplacement);
  }

  for (const opening of guardedHaskamaOpenings) {
    const pattern = new RegExp(`([^\\n])\\s+(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, haskamaSplitReplacement);
  }

  result = attachShortSectionMarkerBodies(result);
  result = preventUnsafeStandaloneLetterParagraphs(result);

  return result;
}

export function splitLongParagraphs(text: string): string {
  const result = text
    .split(/\n{2,}/)
    .map((paragraph) => {
      const words = paragraph.trim().split(/\s+/);

      if (words.length < 55) {
        return paragraph;
      }

      return paragraph
        .replace(/([.:;])\s+(?=[\u0590-\u05ff])/g, (match: string, punctuation: string, offset: number, fullText: string) => {
          const beforePunctuation = fullText.slice(0, offset + 1).trim();

          if (/^[אבגדה]\.$/.test(beforePunctuation)) {
            return `${punctuation} `;
          }

          return `${punctuation}\n\n`;
        })
        .replace(/([!?])\s+(?=[\u0590-\u05ff])/g, "$1\n\n");
    })
    .join("\n\n");

  return preventUnsafeStandaloneLetterParagraphs(result);
}
