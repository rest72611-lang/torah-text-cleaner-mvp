const protectedPhrases = [
  "הכל הולך אחר המראה",
  "ויהי רצון",
  "וכאן המקום",
  "ר׳ יוחנן בן נורי",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function brokenPhrasePatterns(phrase: string): RegExp[] {
  const tokens = phrase.split(/\s+/).filter(Boolean);

  return tokens.slice(0, -1).map((_, index) => {
    const before = tokens.slice(0, index + 1).map(escapeRegExp).join("\\s+");
    const after = tokens.slice(index + 1).map(escapeRegExp).join("\\s+");

    return new RegExp(`${before}(?:\\.\\s*|\\s*\\n\\s*\\n\\s*)${after}`, "g");
  });
}

const protectedPhrasePatterns = protectedPhrases.map((phrase) => ({
  phrase,
  broken: brokenPhrasePatterns(phrase),
}));

export function repairProtectedPhrases(text: string): string {
  return protectedPhrasePatterns.reduce((current, item) => {
    return item.broken.reduce((next, pattern) => next.replace(pattern, item.phrase), current);
  }, text);
}

export function findBrokenProtectedPhrases(text: string): string[] {
  return protectedPhrasePatterns
    .filter((item) =>
      item.broken.some((pattern) => {
        pattern.lastIndex = 0;
        return pattern.test(text);
      }),
    )
    .map((item) => item.phrase);
}
