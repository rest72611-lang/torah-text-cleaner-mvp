import { TextSuggestion } from "../types";
import { isHebrewSectionMarker } from "../suggestions";

const suspicious = [
  { wrong: "בבוד", suggested: "כבוד", reason: "ייתכן שזו טעות OCR של ב/כ", confidence: 0.68 },
  { wrong: "בולם", suggested: "כולם", reason: "ייתכן שזו טעות OCR של ב/כ", confidence: 0.7 },
  { wrong: "בי", suggested: "כי", reason: "ייתכן שזו טעות OCR לפי ההקשר", confidence: 0.58 },
  { wrong: "חיב", suggested: "חייב", reason: "כתיב חסר חשוד בהקשר הלכתי", confidence: 0.72 },
  { wrong: "נראח", suggested: "נראה", reason: "ייתכן חילוף OCR בין ה/ח בסוף מילה", confidence: 0.62 },
  { wrong: "הלבח", suggested: "הלכה", reason: "ייתכן חילוף OCR בין כ/ב/ח במילה הלכתית שכיחה", confidence: 0.6 },
  { wrong: "רמבם", suggested: "רמב״ם", reason: "נראה שחסרו גרשיים בראשי תיבות", confidence: 0.67 },
  { wrong: "רשי", suggested: "רש״י", reason: "נראה שחסרו גרשיים בראשי תיבות", confidence: 0.64 },
  { wrong: "שוע", suggested: "שו״ע", reason: "נראה שחסרו גרשיים בראשי תיבות", confidence: 0.64 },
  { wrong: "סיעת", suggested: "סיע״ת", reason: "נראה שחסרו גרשיים בראשי תיבות תורניים", confidence: 0.64 },
  { wrong: "בסד", suggested: "בס״ד", reason: "נראה שחסרו גרשיים בראשי תיבות תורניים", confidence: 0.66 },
  { wrong: "שליטא", suggested: "שליט״א", reason: "נראה שחסרו גרשיים בתואר רבני", confidence: 0.66 },
  { wrong: "הרהג", suggested: "הרה״ג", reason: "נראה שחסרו גרשיים בתואר רבני", confidence: 0.66 },
  { wrong: "בעזה", suggested: "בעז״ה", reason: "נראה שחסרו גרשיים בראשי תיבות תורניים", confidence: 0.64 },
  { wrong: "ני", suggested: "נ״י", reason: "ייתכן שחסרו גרשיים בתואר או ברכה אחרי שם", confidence: 0.44 },
  { wrong: "ביהמק", suggested: "ביהמ״ק", reason: "נראה שחסרו גרשיים בראשי תיבות תורניים", confidence: 0.64 },
  { wrong: "איצ", suggested: "אי״צ", reason: "נראה שחסרו גרשיים בראשי תיבות הלכתיים", confidence: 0.62 },
  { wrong: "סק", suggested: "ס״ק", reason: "נראה שחסרו גרשיים במראה מקום", confidence: 0.58 },
  { wrong: "קימן", suggested: "סימן", reason: "ייתכן חילוף OCR בין ק/ס במראה מקום", confidence: 0.64 },
  { wrong: "וק ״ס", suggested: "סי׳ / ס״ק", reason: "נראה שמראה מקום או ראשי תיבות נשברו בריווח OCR", confidence: 0.44 },
  { wrong: "יסוקר", suggested: "פסוק / יחזקאל", reason: "מילה חשודה בהקשר של דכתיב; כדאי לבדוק מול המקור", confidence: 0.42 },
  { wrong: "מתרמים", suggested: "מתדמים", reason: "ייתכן חילוף OCR בין ר/ד בהקשר של דמיון למלאכים", confidence: 0.56 },
  { wrong: "סוי״ט", suggested: "סימן / סעיף", reason: "ראשי תיבות או מראה מקום חשוד; כדאי לבדוק מול המקור", confidence: 0.42 },
  { wrong: "שישנע", suggested: "שישבע", reason: "ייתכן חילוף OCR בין נ/ב בהקשר משפטי-הלכתי", confidence: 0.58 },
  { wrong: "לסייס", suggested: "לפייס", reason: "ייתכן חילוף OCR בין ס/פ", confidence: 0.6 },
  { wrong: "אס", suggested: "את / אם", reason: "מילה חשודה; ההקשר יקבע אם זו את או אם", confidence: 0.45 },
  { wrong: "עס", suggested: "עם", reason: "ייתכן חילוף OCR בין ס/ם בסוף מילה", confidence: 0.65 },
  { wrong: "התונע", suggested: "התובע", reason: "ייתכן חילוף OCR בין נ/ב", confidence: 0.6 },
  { wrong: "שיין", suggested: "שייך / שאין", reason: "מילה חשודה; ההקשר יקבע את הקריאה", confidence: 0.45 },
  { wrong: "מנדי", suggested: "מנדין", reason: "ייתכן שנשמטה אות סופית", confidence: 0.58 },
  { wrong: "נשנועח", suggested: "שבועת", reason: "מילה חשודה בהקשר של היסת; כדאי לבדוק מול המקור", confidence: 0.5 },
  { wrong: "מחירי", suggested: "מתירין", reason: "ייתכן חילוף OCR בין ח/ת ונשירת אות סופית", confidence: 0.48 },
  { wrong: "יממשא״כ", suggested: "ממשא״כ / משא״כ", reason: "ראשי תיבות או מילה שנדבקה; כדאי לבדוק מול המקור", confidence: 0.45 },
  { wrong: "הרישוניס", suggested: "הראשונים", reason: "ייתכן חילוף OCR בין ם/ס ושיבוש אותיות במילה תורנית שכיחה", confidence: 0.58 },
  { wrong: "בשכת", suggested: "בשבת", reason: "ייתכן חילוף OCR בין כ/ב", confidence: 0.62 },
  { wrong: "גאמת", suggested: "באמת", reason: "ייתכן חילוף OCR בין ג/ב בתחילת מילה", confidence: 0.55 },
  { wrong: "כגיצכ", suggested: "ביצה", reason: "מילה חשודה בהקשר של דף ומראה מקום; כדאי לבדוק מול המקור", confidence: 0.48 },
  { wrong: "גף", suggested: "דף", reason: "ייתכן חילוף OCR בין ג/ד במראה מקום", confidence: 0.65 },
  { wrong: "מוקנה", suggested: "מוקצה", reason: "ייתכן חילוף OCR בהקשר הלכתי של שבת", confidence: 0.54 },
  { wrong: "ואץ", suggested: "ואין", reason: "ייתכן חילוף OCR בין ץ/ין", confidence: 0.58 },
  { wrong: "הדטת", suggested: "הדעת", reason: "ייתכן חילוף OCR בין ט/ע", confidence: 0.56 },
  { wrong: "משוס", suggested: "משום", reason: "ייתכן חילוף OCR בין ס/ם בסוף מילה", confidence: 0.68 },
  { wrong: "גשכת", suggested: "בשבת", reason: "ייתכן חילוף OCR בין ג/ב וכ/ב", confidence: 0.56 },
  { wrong: "בלומת", suggested: "כלומר", reason: "ייתכן חילוף OCR במילת קישור למדנית שכיחה", confidence: 0.5 },
  { wrong: "גבלה", suggested: "נבילה", reason: "מילה חשודה בהקשר הלכתי; ייתכן חילוף OCR בין ג/נ וב/י", confidence: 0.5 },
  { wrong: "סופן", suggested: "מוסיף / סופן", reason: "מילה חשודה; ייתכן שיבוש OCR אך ההקשר צריך להכריע", confidence: 0.42 },
  { wrong: "חויה", suggested: "חיה / חויה", reason: "מילה חשודה בהקשר הלכתי; כדאי לבדוק מול המקור", confidence: 0.42 },
  { wrong: "בטוסיך", suggested: "במוסיף / בתוספת", reason: "מילה חשודה; ייתכן שיבוש OCR סביב מונח הלכתי", confidence: 0.44 },
  { wrong: "ובטוסיך", suggested: "ובמוסיף / ובתוספת", reason: "מילה חשודה; ייתכן שיבוש OCR סביב מונח הלכתי", confidence: 0.44 },
  { wrong: "דאסור", suggested: "אסור / דאסור", reason: "ייתכן שזה לשון ארמית תקינה או שיבוש OCR; כדאי לבדוק לפי ההקשר", confidence: 0.4 },
  { wrong: "האסטיר", suggested: "האיסור / השוכר", reason: "מילה חשודה בהקשר הלכתי; כדאי לבדוק מול המקור", confidence: 0.45 },
  { wrong: "שםם", suggested: "שם / שכר", reason: "רצף אותיות חשוד; ייתכן שיבוש OCR או הדבקת אות", confidence: 0.42 },
  { wrong: "מוחר", suggested: "מותר", reason: "ייתכן חילוף OCR בין ח/ת במילה הלכתית שכיחה", confidence: 0.62 },
  { wrong: "משב", suggested: "מ״ב / משנ״ב", reason: "ייתכן קיצור שבור של משנה ברורה או מ״ב", confidence: 0.5 },
  { wrong: "ובמשב", suggested: "ובמ״ב / ובמשנ״ב", reason: "ייתכן קיצור שבור של משנה ברורה או מ״ב", confidence: 0.5 },
  { wrong: "ס״קיז", suggested: "ס״ק י״ז", reason: "נראה שמראה מקום נדבק ללא רווח", confidence: 0.58 },
  { wrong: "ק״ק", suggested: "ס״ק / ק״ק", reason: "ראשי תיבות או מראה מקום חשוד; כדאי לבדוק לפי ההקשר", confidence: 0.42 },
  { wrong: "חכמיס", suggested: "חכמים", reason: "ייתכן חילוף OCR בין ם/ס בסוף מילה", confidence: 0.7 },
  { wrong: "פעמיס", suggested: "פעמים", reason: "ייתכן חילוף OCR בין ם/ס בסוף מילה", confidence: 0.7 },
];

const manualReviewFragments = [
  "מקאסר",
  "פשוס",
  "משיבא",
  "מספקא",
  "דליהא",
  "להוחר",
  "מהצקי",
  "נחלע",
  "שבקנא",
  "בא ים",
  "בי את",
  "איר",
];

const commonHebrewWords = new Set([
  "אדם",
  "אבל",
  "אחר",
  "אמר",
  "אינו",
  "איסור",
  "אלו",
  "אמת",
  "בזה",
  "בכל",
  "בשם",
  "דבר",
  "דין",
  "הוא",
  "היה",
  "היו",
  "וכן",
  "יכול",
  "כאן",
  "כיון",
  "כלום",
  "כתב",
  "לכן",
  "לפי",
  "מותר",
  "מצוה",
  "משום",
  "נראה",
  "ספר",
  "צריך",
  "קודם",
  "ראה",
  "ראו",
  "שאין",
  "שיש",
  "שלא",
  "שם",
  "תורה",
]);

function addManualReviewSuggestion(suggestions: TextSuggestion[], original: string, confidence: number): void {
  if (isHebrewSectionMarker(original)) {
    return;
  }

  if (suggestions.some((suggestion) => suggestion.original === original)) {
    return;
  }

  suggestions.push({
    id: crypto.randomUUID(),
    type: "suspicious_word",
    original,
    suggested: original,
    reason: "Suspicious OCR-like Hebrew word; check manually",
    confidence,
  });
}

function looksLikeSuspiciousHebrewShape(word: string): boolean {
  if (isHebrewSectionMarker(word)) {
    return false;
  }

  if (word.length < 4 || commonHebrewWords.has(word)) {
    return false;
  }

  if (/(?:קאס|צק|חלע|ליהא|הוחר|שבק|יבי|יבא|וס$|יס$|ס$)/.test(word)) {
    return true;
  }

  return /[א-ת][״׳'][א-ת]{3,}/.test(word);
}

export function detectSuspiciousOcrWords(text: string): TextSuggestion[] {
  const suggestions: TextSuggestion[] = [];

  for (const item of suspicious) {
    const pattern = new RegExp(`(^|\\s)${item.wrong}(?=\\s|$|[.,:;!?])`, "g");
    let match: RegExpExecArray | null;

    while ((match = pattern.exec(text)) !== null) {
      if (isHebrewSectionMarker(match[0])) {
        continue;
      }

      suggestions.push({
        id: crypto.randomUUID(),
        type: "suspicious_word",
        original: item.wrong,
        suggested: item.suggested,
        reason: item.reason,
        confidence: item.confidence,
      });
    }
  }

  const contextualSuspicious = [
    {
      pattern: /(שכר[^.\n]{0,50}מזונות|מזונות[^.\n]{0,50}(?:שכר|ליתן|צדקה))/g,
      original: "מזונות",
      suggested: "מעות / מזונות",
      reason: "מילה תקינה אך חשודה בהקשר של שכר, נתינה או צדקה; כדאי לבדוק מול המקור",
      confidence: 0.38,
    },
  ];

  for (const item of contextualSuspicious) {
    let match: RegExpExecArray | null;

    while ((match = item.pattern.exec(text)) !== null) {
      suggestions.push({
        id: crypto.randomUUID(),
        type: "suspicious_word",
        original: item.original,
        suggested: item.suggested,
        reason: item.reason,
        confidence: item.confidence,
      });
    }
  }

  const verseLikePattern = /(ביום\s+שמיני|שנאמר:\s+[^.\n]{0,40}שמיני|ימול\s+[^.\n]{0,40}שמיני|ערלתו\s+[^.\n]{0,40}שמיני)/g;
  let verseMatch: RegExpExecArray | null;

  while ((verseMatch = verseLikePattern.exec(text)) !== null) {
    suggestions.push({
      id: crypto.randomUUID(),
      type: "suspicious_word",
      original: "שמיני",
      suggested: "השמיני",
      reason: "בהקשר של פסוק או דין מילה ייתכן שחסרה ה״א הידיעה",
      confidence: 0.6,
    });
  }

  for (const fragment of manualReviewFragments) {
    const pattern = new RegExp(`(^|\\s)${fragment}(?=\\s|$|[.,:;!?])`, "g");

    if (pattern.test(text)) {
      addManualReviewSuggestion(suggestions, fragment, fragment.includes(" ") ? 0.52 : 0.58);
    }
  }

  const wordPattern = /[\u0590-\u05ff][\u0590-\u05ff״׳']{2,12}/g;
  let wordMatch: RegExpExecArray | null;
  let shapeCount = 0;

  while ((wordMatch = wordPattern.exec(text)) !== null && shapeCount < 6) {
    const original = wordMatch[0];

    if (isHebrewSectionMarker(original) || !looksLikeSuspiciousHebrewShape(original)) {
      continue;
    }

    shapeCount += 1;
    addManualReviewSuggestion(suggestions, original, 0.44);
  }

  const mergedHaskamaTokenPattern = /[\u0590-\u05ff]{12,}/g;
  let mergedMatch: RegExpExecArray | null;
  let mergedCount = 0;

  while ((mergedMatch = mergedHaskamaTokenPattern.exec(text)) !== null && mergedCount < 3) {
    const original = mergedMatch[0];

    if (!/(ספר|מחבר|הערות|הסכמה|הקדמה|תשובות|הלכות)/.test(original)) {
      continue;
    }

    mergedCount += 1;
    suggestions.push({
      id: crypto.randomUUID(),
      type: "suspicious_word",
      original,
      suggested: original,
      reason: "מילה ארוכה שנראית אולי מחוברת סביב לשון הסכמה או הקדמה; כדאי לבדוק אם חסר רווח",
      confidence: 0.34,
    });
  }

  return suggestions;
}
