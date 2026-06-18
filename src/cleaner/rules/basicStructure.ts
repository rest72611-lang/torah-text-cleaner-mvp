export function splitAfterShememar(text: string): string {
  return text.replace(/שנאמר:\s*/g, "שנאמר:\n\n");
}

export function splitCommonParagraphStarts(text: string): string {
  return text
    .replace(/\s+(וראיתי להתחיל)/g, "\n\n$1")
    .replace(/\s+(המל מברך קודם שימול:)/g, "\n\n$1");
}
