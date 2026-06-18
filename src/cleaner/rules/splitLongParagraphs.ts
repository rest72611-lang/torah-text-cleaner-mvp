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
  "וכן",
  "ועוד יש",
  "ועוד",
  "וביאור הדבר",
  "ומכל מקום",
  "ובזה",
  "והטעם",
  "ובאמת",
  "ולכאורה",
  "וקשה",
  "ויש לומר",
  "ולענין",
  "ועיין",
  "ופירש רש״י",
  "ורש״י",
  "ובתוספות",
  "והקשו",
  "ויהי רצון",
  "וכאן המקום",
];

const gluedLeadingVavOpenings = [
  "וכאן המקום",
];

const spacedOpenings = [
  "אמנם",
  "אבל",
  "נמצא",
  "מכל מקום",
  "עוד יש",
  "מעתה",
  "תדע",
  "דלרבא",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function splitReplacement(previous: string, opening: string): string {
  const separator = /[.!?:;׃^]$/.test(previous) ? "" : ".";
  return `${previous}${separator}\n\n${opening}`;
}

export function splitBeforeParagraphOpenings(text: string): string {
  let result = text;

  result = result.replace(/([^\n])\s+([בג])\s+(?=[\u0590-\u05ff])/g, "$1\n\n$2. ");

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

  for (const opening of spacedOpenings) {
    const pattern = new RegExp(`([^\\n])\\s+(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, (_match, previous: string, matchedOpening: string) =>
      splitReplacement(previous, matchedOpening),
    );
  }

  return result;
}

export function splitLongParagraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => {
      const words = paragraph.trim().split(/\s+/);

      if (words.length < 55) {
        return paragraph;
      }

      return paragraph
        .replace(/([.:;])\s+(?=[\u0590-\u05ff])/g, "$1\n\n")
        .replace(/([!?])\s+(?=[\u0590-\u05ff])/g, "$1\n\n");
    })
    .join("\n\n");
}
