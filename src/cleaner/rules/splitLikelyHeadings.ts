export type HeadingSplitMatch = {
  original: string;
  suggested: string;
};

const openingWords = [
  "חייב",
  "צריך",
  "אסור",
  "מותר",
  "המל",
  "וכן",
  "ואם",
  "אבל",
  "ראוי",
  "נוהגים",
  "יש",
  "אין",
  "מצוה",
  "מברך",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function findLikelyHeadingSplits(text: string): HeadingSplitMatch[] {
  const matches: HeadingSplitMatch[] = [];

  for (const word of openingWords) {
    const pattern = new RegExp(`(^|\\n)([\\u0590-\\u05ff\\"' ]{3,35})\\s+(${word})(?=\\s)`, "g");
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
      const heading = (match[2] ?? "").trim();
      const firstWord = match[3] ?? "";

      if (!heading) continue;
      if (heading.length > 35) continue;
      const headingWords = heading.split(/\s+/);
      if (headingWords.length < 2) continue;
      if (headingWords.length > 5) continue;

      matches.push({
        original: `${heading} ${firstWord}`,
        suggested: `${heading}\n\n${firstWord}`,
      });
    }
  }

  return matches;
}

export function splitLikelyHeadings(text: string): string {
  let result = text;

  for (const item of findLikelyHeadingSplits(text)) {
    result = result.replace(new RegExp(escapeRegExp(item.original), "g"), item.suggested);
  }

  return result;
}
