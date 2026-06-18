export function splitAfterMarkers(text: string): string {
  return text.replace(/(שנאמר:)\s*/g, "$1\n\n");
}
