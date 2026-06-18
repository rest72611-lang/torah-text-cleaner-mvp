const paragraphOpenings = [
  "וראיתי",
  "והנה",
  "אמנם",
  "ולפי זה",
  "ועל כן",
  "נמצא",
  "וכן נראה",
  "וביאור הדבר",
];

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function splitBeforeParagraphOpenings(text: string): string {
  let result = text;

  for (const opening of paragraphOpenings) {
    const pattern = new RegExp(`([^\\n])\\s+(${escapeRegExp(opening)})(?=\\s|[.,:;!?]|$)`, "g");
    result = result.replace(pattern, "$1\n\n$2");
  }

  return result;
}

export function splitLongParagraphs(text: string): string {
  return text
    .split(/\n{2,}/)
    .map((paragraph) => {
      const words = paragraph.trim().split(/\s+/);

      if (words.length < 70) {
        return paragraph;
      }

      return paragraph.replace(/([.:;])\s+(?=[\u0590-\u05ff])/g, "$1\n\n");
    })
    .join("\n\n");
}
