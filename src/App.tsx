import { useMemo, useState } from "react";
import { cleanText } from "./cleaner/cleanText";
import { CleanTextResult, SuggestionType, TextSuggestion } from "./cleaner/types";
import { findBrokenProtectedPhrases } from "./cleaner/protectedPhrases";
import { TorahSample, torahSamples } from "./samples/torahSamples";

type QualityStatus = "Good" | "Needs review" | "Bad";
type QualityLabel = "Excellent" | "Good" | "Review recommended" | "Needs review" | "Bad";

type QualityReportSample = {
  id: string;
  title: string;
  rawLength: number;
  cleanedLength: number;
  suggestionCount: number;
  suggestionTypes: Partial<Record<SuggestionType, number>>;
  warnings: string[];
  score: number;
  status: QualityStatus;
  label: QualityLabel;
};

type BatchReport = {
  totalSamples: number;
  samplesWithSuggestions: number;
  samplesWithoutSuggestions: number;
  totalSuggestions: number;
  averageSuggestionsPerSample: number;
  averageScore: number;
  mostCommonSuggestionTypes: Array<[SuggestionType, number]>;
  samplesThatNeedReview: number;
  worstSamples: QualityReportSample[];
  samples: QualityReportSample[];
};

const typeLabels: Record<SuggestionType, string> = {
  heading_split: "heading_split",
  suspicious_word: "suspicious_word",
  suspicious_marker: "suspicious_marker",
  paragraph_split: "paragraph_structure",
  footnote_split: "footnote_split",
  reference_structure: "reference_structure",
  technical_cleanup: "technical_cleanup",
};

function normalizedForComparison(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function normalizedForSimilarity(text: string): string {
  return normalizedForComparison(text).replace(/[.,:;!?׳³׳´"']/g, "");
}

function similarityScore(left: string, right: string): number {
  const leftWords = new Set(normalizedForExpectedSimilarity(left).split(/\s+/).filter(Boolean));
  const rightWords = new Set(normalizedForExpectedSimilarity(right).split(/\s+/).filter(Boolean));

  if (leftWords.size === 0 && rightWords.size === 0) {
    return 1;
  }

  let shared = 0;

  for (const word of leftWords) {
    if (rightWords.has(word)) {
      shared += 1;
    }
  }

  return shared / Math.max(leftWords.size, rightWords.size);
}

function looksMessy(rawText: string): boolean {
  const trimmed = rawText.trim();
  const words = trimmed.split(/\s+/).filter(Boolean);
  const hasLongSingleBlock = trimmed.length > 450 && !/\n\s*\n/.test(trimmed);
  const hasSpacingNoise = /\s{2,}| [.,:;!?]|[.,:;!?](?=\S)/.test(trimmed);
  const hasMarkers = /(?:^|\s)(?:\^|[*_]|[\u05d0-\u05ea]\s*(?:[.'"׳״]))(?:\s|$)/.test(trimmed);
  const hasVeryLongWord = /[^\s]{28,}/.test(trimmed);

  return words.length > 20 && (hasLongSingleBlock || hasSpacingNoise || hasMarkers || hasVeryLongWord);
}

function isOnlyPunctuationOrMarker(text: string): boolean {
  const trimmed = text.trim();

  if (!trimmed) {
    return true;
  }

  if (/^[^\p{L}\p{N}]+$/u.test(trimmed)) {
    return true;
  }

  return /^[\u05d0-\u05eaA-Za-z](?:[.'"׳״:]|\.)?$/.test(trimmed);
}

function isOneLetterHebrewMarker(text: string): boolean {
  return /^[\u05d0-\u05ea](?:[.'"׳³׳´:]|\.)$/.test(text.trim());
}

function normalizedForExpectedSimilarity(text: string): string {
  return normalizedForComparison(text).replace(/[.,:;!?\u05f3\u05f4"']/g, "");
}

function isWeakSuggestionOriginal(text: string): boolean {
  const trimmed = text.trim();

  if (!trimmed) {
    return true;
  }

  if (/^[^\p{L}\p{N}]+$/u.test(trimmed)) {
    return true;
  }

  return /^[\u05d0-\u05eaA-Za-z](?:[.'"\u05f3\u05f4:]|\.)?$/.test(trimmed);
}

function isOneLetterHebrewMarkerStrict(text: string): boolean {
  return /^[\u05d0-\u05ea](?:[.'"\u05f3\u05f4:]|\.)$/.test(text.trim());
}

function hasUsefulIdenticalReason(suggestion: TextSuggestion): boolean {
  const reason = suggestion.reason.trim();

  return (
    reason.length >= 12 &&
    ["suspicious_word", "suspicious_marker", "reference_structure", "paragraph_split"].includes(suggestion.type)
  );
}

function countSuggestionTypes(suggestions: TextSuggestion[]): Partial<Record<SuggestionType, number>> {
  return suggestions.reduce<Partial<Record<SuggestionType, number>>>((counts, suggestion) => {
    counts[suggestion.type] = (counts[suggestion.type] ?? 0) + 1;
    return counts;
  }, {});
}

function hasVeryLongCleanedParagraph(text: string): boolean {
  return text
    .split(/\n{2,}/)
    .some((paragraph) => {
      const words = paragraph.trim().split(/\s+/).filter(Boolean);
      return paragraph.trim().length > 650 || words.length > 95;
    });
}

function cleanedParagraphs(text: string): string[] {
  return text.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean);
}

function hasStandaloneSingleLetterLine(text: string): boolean {
  return text.split(/\n+/).some((line) => /^[\u05d0-\u05ea]$/.test(line.trim()));
}

function hasStandaloneMarkerLine(text: string): boolean {
  return text.split(/\n+/).some((line) => /^[\u05d0-\u05ea]\.$/.test(line.trim()));
}

function hasPossibleOverSplitting(rawText: string, cleanedText: string): boolean {
  const rawParagraphCount = cleanedParagraphs(rawText).length;
  const paragraphs = cleanedParagraphs(cleanedText);
  const veryShortParagraphs = paragraphs.filter((paragraph) => {
    const words = paragraph.split(/\s+/).filter(Boolean);
    return paragraph.length <= 6 || words.length <= 1;
  }).length;

  if (rawParagraphCount <= 1 && paragraphs.length >= 5 && veryShortParagraphs >= 1) {
    return true;
  }

  return paragraphs.length >= rawParagraphCount + 5 && veryShortParagraphs >= 2;
}

function scorePenaltyForWarning(warning: string): number {
  if (
    warning.includes("protected phrase") ||
    warning.includes("known bad split") ||
    warning.includes("Standalone single-letter line") ||
    warning.includes("Standalone Hebrew marker line") ||
    warning.includes("No suggestions") ||
    warning.includes("much shorter")
  ) {
    return 35;
  }

  if (
    warning.includes("Many suggestions") ||
    warning.includes("Possible over-splitting") ||
    warning.includes("too many suspicious_word") ||
    warning.includes("unusually high") ||
    warning.includes("punctuation") ||
    warning.includes("one-letter Hebrew marker") ||
    warning.includes("identical original/suggested")
  ) {
    return 25;
  }

  if (
    warning.includes("Only generic cleanup") ||
    warning.includes("very long paragraphs") ||
    warning.includes("almost identical")
  ) {
    return 15;
  }

  return 10;
}

function labelForScore(score: number, warnings: string[]): QualityLabel {
  const hasSeriousWarning = warnings.some((warning) => scorePenaltyForWarning(warning) >= 25);

  if (score >= 95 && warnings.length === 0) {
    return "Excellent";
  }

  if (score >= 90) {
    return hasSeriousWarning ? "Review recommended" : "Good";
  }

  if (score >= 75) {
    return warnings.length > 0 ? "Review recommended" : "Good";
  }

  if (score >= 55) {
    return "Needs review";
  }

  return "Bad";
}

function statusForLabel(label: QualityLabel): QualityStatus {
  if (label === "Bad") {
    return "Bad";
  }

  if (label === "Excellent" || label === "Good") {
    return "Good";
  }

  return "Needs review";
}

function selectWorstSamples(samples: QualityReportSample[]): QualityReportSample[] {
  const belowPerfect = samples.filter((sample) => sample.score < 100);
  const pool = belowPerfect.length >= 5 ? belowPerfect : samples;

  return [...pool]
    .sort((a, b) => {
      if (a.warnings.length !== b.warnings.length) {
        return b.warnings.length - a.warnings.length;
      }

      return a.score - b.score;
    })
    .slice(0, 5);
}

function buildSampleQualityReport(sample: TorahSample, result: CleanTextResult): QualityReportSample {
  const rawLength = sample.raw.length;
  const cleanedLength = result.cleanedText.length;
  const suggestionCount = result.suggestions.length;
  const suggestionTypes = countSuggestionTypes(result.suggestions);
  const warnings: string[] = [];
  const suggestionTypeNames = Object.keys(suggestionTypes) as SuggestionType[];
  const onlyGenericCleanup = suggestionTypeNames.length === 1 && suggestionTypes.technical_cleanup === suggestionCount;
  const suspiciousWordCount = suggestionTypes.suspicious_word ?? 0;
  const rawWords = sample.raw.trim().split(/\s+/).filter(Boolean).length;
  const rawComparable = normalizedForComparison(sample.raw);
  const cleanedComparable = normalizedForComparison(result.cleanedText);
  const lengthDeltaRatio = rawLength === 0 ? 0 : Math.abs(rawLength - cleanedLength) / rawLength;
  const expectedSimilarity = sample.expected ? similarityScore(result.cleanedText, sample.expected) : 0;
  const sameParagraphShape =
    sample.raw.split(/\n{2,}/).filter((part) => part.trim()).length ===
    result.cleanedText.split(/\n{2,}/).filter((part) => part.trim()).length;

  if (suggestionCount === 0 && looksMessy(sample.raw)) {
    warnings.push("No suggestions, but the raw text looks messy.");
  }

  if (suggestionCount === 0 && rawComparable !== cleanedComparable) {
    warnings.push("Cleaned text changed significantly, but no suggestions were emitted.");
  }

  if (onlyGenericCleanup) {
    warnings.push("Only generic cleanup detected; check whether structure improved enough.");
  }

  const brokenProtectedPhrases = findBrokenProtectedPhrases(result.cleanedText);

  for (const phrase of brokenProtectedPhrases) {
    warnings.push(`Known protected phrase was split by cleanup logic: ${phrase}`);
  }

  if (result.cleanedText.includes("הכל הולך.\n\nאחר המראה") || result.cleanedText.includes("הכל הולך. אחר המראה")) {
    warnings.push("Cleaned text contains a known bad split: הכל הולך / אחר המראה.");
  }

  if (suggestionCount > 25 || (rawWords > 0 && suggestionCount / rawWords > 0.18)) {
    warnings.push("Suggestion count is unusually high.");
  }

  if (suggestionCount > 15) {
    warnings.push("Many suggestions; manual review recommended.");
  }

  if (suspiciousWordCount > 10 && rawWords < 250) {
    warnings.push("Many suspicious_word suggestions for this sample length; manual review recommended.");
  }

  if (
    rawComparable !== cleanedComparable &&
    lengthDeltaRatio < 0.02 &&
    sameParagraphShape &&
    looksMessy(sample.raw)
  ) {
    warnings.push("Cleaned text is almost identical to raw text.");
  }

  if (rawLength > 120 && cleanedLength / rawLength < 0.72) {
    warnings.push("Cleaned text became much shorter than raw text.");
  }

  if (hasVeryLongCleanedParagraph(result.cleanedText)) {
    warnings.push("Cleaned text still contains very long paragraphs after cleanup.");
  }

  if (hasStandaloneSingleLetterLine(result.cleanedText)) {
    warnings.push("Standalone single-letter line detected");
  }

  if (hasStandaloneMarkerLine(result.cleanedText)) {
    warnings.push("Standalone Hebrew marker line detected; marker should be attached to meaningful following text.");
  }

  if (hasPossibleOverSplitting(sample.raw, result.cleanedText)) {
    warnings.push("Possible over-splitting");
  }

  const identicalWithoutReason = result.suggestions.filter(
    (suggestion) =>
      suggestion.original.trim() === suggestion.suggested.trim() && !hasUsefulIdenticalReason(suggestion),
  ).length;

  if (identicalWithoutReason > 0) {
    warnings.push(`${identicalWithoutReason} suggestion(s) have identical original/suggested text without a useful reason.`);
  }

  const weakOriginals = result.suggestions.filter((suggestion) => isWeakSuggestionOriginal(suggestion.original)).length;

  if (weakOriginals > 0) {
    warnings.push(`${weakOriginals} suggestion(s) use only punctuation or a one-letter marker as the original text.`);
  }

  const oneLetterMarkers = result.suggestions.filter((suggestion) => isOneLetterHebrewMarkerStrict(suggestion.original)).length;

  if (oneLetterMarkers > 0) {
    warnings.push(`${oneLetterMarkers} suggestion(s) use a one-letter Hebrew marker like א׳ / ב׳ / ג׳ as the original text.`);
  }

  let score = Math.max(0, 100 - warnings.reduce((penalty, warning) => penalty + scorePenaltyForWarning(warning), 0));

  if (suggestionCount === 0) {
    score = Math.min(score, rawComparable === cleanedComparable ? 82 : 72);
  }

  if (onlyGenericCleanup) {
    score = Math.min(score, expectedSimilarity >= 0.94 ? 94 : 90);
  }

  if (suggestionCount > 15) {
    score = Math.min(score, 84);
  }

  if (warnings.some((warning) => warning.includes("Standalone single-letter line"))) {
    score = Math.min(score, 50);
  }

  if (warnings.some((warning) => warning.includes("Standalone Hebrew marker line"))) {
    score = Math.min(score, 60);
  }

  if (warnings.some((warning) => warning.includes("Possible over-splitting"))) {
    score = Math.min(score, 70);
  }

  if (suspiciousWordCount > 10 && rawWords < 250) {
    score = Math.min(score, 84);
  }

  if (suggestionCount > 0 && rawLength > 0) {
    const suggestionsPerThousandChars = (suggestionCount / rawLength) * 1000;

    if (suggestionsPerThousandChars > 35) {
      score -= 10;
    } else if (suggestionsPerThousandChars > 22) {
      score -= 5;
    }
  }

  score = Math.max(0, Math.round(score));
  const label = labelForScore(score, warnings);
  const status = statusForLabel(label);

  return {
    id: sample.id,
    title: sample.title,
    rawLength,
    cleanedLength,
    suggestionCount,
    suggestionTypes,
    warnings,
    score,
    status,
    label,
  };
}

function buildQualityReport(): BatchReport {
  const samples = torahSamples.map((sample) => buildSampleQualityReport(sample, cleanText(sample.raw)));
  const totalSuggestions = samples.reduce((sum, sample) => sum + sample.suggestionCount, 0);
  const typeTotals = samples.reduce<Partial<Record<SuggestionType, number>>>((totals, sample) => {
    for (const [type, count] of Object.entries(sample.suggestionTypes) as Array<[SuggestionType, number]>) {
      totals[type] = (totals[type] ?? 0) + count;
    }

    return totals;
  }, {});

  return {
    totalSamples: samples.length,
    samplesWithSuggestions: samples.filter((sample) => sample.suggestionCount > 0).length,
    samplesWithoutSuggestions: samples.filter((sample) => sample.suggestionCount === 0).length,
    totalSuggestions,
    averageSuggestionsPerSample: samples.length === 0 ? 0 : totalSuggestions / samples.length,
    averageScore: samples.length === 0 ? 0 : samples.reduce((sum, sample) => sum + sample.score, 0) / samples.length,
    mostCommonSuggestionTypes: (Object.entries(typeTotals) as Array<[SuggestionType, number]>).sort((a, b) => b[1] - a[1]),
    samplesThatNeedReview: samples.filter((sample) => sample.status !== "Good").length,
    worstSamples: selectWorstSamples(samples),
    samples,
  };
}

function App() {
  const [manualText, setManualText] = useState("");
  const [result, setResult] = useState<CleanTextResult | null>(null);
  const [cleanedText, setCleanedText] = useState("");
  const [suggestions, setSuggestions] = useState<TextSuggestion[]>([]);
  const [selectedSampleId, setSelectedSampleId] = useState(torahSamples[0].id);
  const [loadedSample, setLoadedSample] = useState<TorahSample | null>(null);
  const [batchReport, setBatchReport] = useState<BatchReport | null>(null);

  const selectedSample = useMemo(
    () => torahSamples.find((sample) => sample.id === selectedSampleId) ?? torahSamples[0],
    [selectedSampleId],
  );

  function applyResult(rawText: string, sample: TorahSample | null = null) {
    const nextResult = cleanText(rawText);

    setManualText(rawText);
    setResult(nextResult);
    setCleanedText(nextResult.cleanedText);
    setSuggestions(nextResult.suggestions);
    setLoadedSample(sample);
  }

  function loadSample() {
    applyResult(selectedSample.raw, selectedSample);
  }

  function handleClean() {
    applyResult(manualText, null);
  }

  function runBatchCheck() {
    setBatchReport(buildQualityReport());
  }

  function approveSuggestion(suggestion: TextSuggestion) {
    setCleanedText((current) => current.replace(suggestion.original, suggestion.suggested));
    setSuggestions((current) => current.filter((item) => item.id !== suggestion.id));
  }

  function rejectSuggestion(id: string) {
    setSuggestions((current) => current.filter((item) => item.id !== id));
  }

  async function copyCleanedText() {
    await navigator.clipboard.writeText(cleanedText);
    alert("Cleaned text copied");
  }

  function exportTxt() {
    const blob = new Blob([cleanedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");

    link.href = url;
    link.download = "cleaned-torah-text.txt";
    link.click();

    URL.revokeObjectURL(url);
  }

  return (
    <main className="app">
      <section className="hero" dir="rtl">
        <h1>Torah Text Cleaner MVP</h1>
        <p>מנקה טקסטים תורניים אחרי OCR או העתקה ידנית</p>
      </section>

      <section className="toolbar" dir="rtl" aria-label="דוגמאות בדיקה">
        <div>
          <h2>דוגמאות בדיקה</h2>
          <p>בחר דוגמה כדי לבדוק פיצול מבני, זיהוי OCR ומראי מקום.</p>
        </div>

        <div className="sample-controls">
          <select
            value={selectedSampleId}
            onChange={(event) => setSelectedSampleId(event.target.value)}
            aria-label="בחר דוגמה"
          >
            {torahSamples.map((sample) => (
              <option key={sample.id} value={sample.id}>
                {sample.title}
              </option>
            ))}
          </select>

          <button onClick={loadSample}>טען דוגמה</button>
          <button className="secondary" onClick={runBatchCheck}>
            Quality Report / דוח איכות
          </button>
        </div>
      </section>

      {loadedSample && (
        <section className="sample-notes" dir="rtl">
          <h3>{loadedSample.title}</h3>
          <ul>
            {loadedSample.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>
      )}

      {batchReport && (
        <section className="quality-report" dir="ltr" aria-label="Quality Report / דוח איכות">
          <div className="quality-header">
            <div>
              <h2>Quality Report / דוח איכות</h2>
              <p>Development-only technical signal for sample cleanup quality.</p>
            </div>
            <strong>{batchReport.samplesThatNeedReview} need review</strong>
          </div>

          <div className="quality-totals">
            <div>
              <strong>Total samples</strong>
              <span>{batchReport.totalSamples}</span>
            </div>
            <div>
              <strong>With suggestions</strong>
              <span>{batchReport.samplesWithSuggestions}</span>
            </div>
            <div>
              <strong>Without suggestions</strong>
              <span>{batchReport.samplesWithoutSuggestions}</span>
            </div>
            <div>
              <strong>Total suggestions</strong>
              <span>{batchReport.totalSuggestions}</span>
            </div>
            <div>
              <strong>Avg suggestions/sample</strong>
              <span>{batchReport.averageSuggestionsPerSample.toFixed(1)}</span>
            </div>
            <div>
              <strong>Average score</strong>
              <span>{batchReport.averageScore.toFixed(0)}</span>
            </div>
            <div>
              <strong>Most common types</strong>
              <span>
                {batchReport.mostCommonSuggestionTypes.length === 0
                  ? "None"
                  : batchReport.mostCommonSuggestionTypes
                      .slice(0, 3)
                      .map(([type, count]) => `${typeLabels[type]}: ${count}`)
                      .join(", ")}
              </span>
            </div>
          </div>

          <div className="quality-worst">
            <strong>Worst samples</strong>
            <ol>
              {batchReport.worstSamples.map((sample) => (
                <li key={sample.id}>
                  <span dir="rtl">{sample.title}</span>
                  <b>{sample.score}/100</b>
                </li>
              ))}
            </ol>
          </div>

          <div className="quality-samples">
            {batchReport.samples.map((sample) => (
              <article key={sample.id} className={`quality-sample quality-${sample.status.toLowerCase().replace(" ", "-")}`}>
                <div className="quality-sample-header">
                  <h3 dir="rtl">{sample.title}</h3>
                  <span>{sample.label} - {sample.score}/100</span>
                </div>

                <dl className="quality-metrics">
                  <div>
                    <dt>Raw length</dt>
                    <dd>{sample.rawLength}</dd>
                  </div>
                  <div>
                    <dt>Cleaned length</dt>
                    <dd>{sample.cleanedLength}</dd>
                  </div>
                  <div>
                    <dt>Suggestions</dt>
                    <dd>{sample.suggestionCount}</dd>
                  </div>
                  <div>
                    <dt>Score</dt>
                    <dd>{sample.score}</dd>
                  </div>
                </dl>

                <div className="quality-types">
                  <strong>Suggestion types</strong>
                  {Object.keys(sample.suggestionTypes).length === 0 ? (
                    <span>None</span>
                  ) : (
                    <ul>
                      {(Object.entries(sample.suggestionTypes) as Array<[SuggestionType, number]>).map(([type, count]) => (
                        <li key={type}>
                          {typeLabels[type]}: {count}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                {sample.warnings.length > 0 && (
                  <div className="quality-warnings">
                    <strong>Warnings</strong>
                    <ul>
                      {sample.warnings.map((warning) => (
                        <li key={warning}>{warning}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            ))}
          </div>
        </section>
      )}

      <section className="input-area" dir="rtl">
        <div className="actions">
          <button onClick={handleClean} disabled={!manualText.trim()}>
            נקה טקסט
          </button>
        </div>

        <textarea
          dir="rtl"
          value={manualText}
          onChange={(event) => setManualText(event.target.value)}
          placeholder="הדבק כאן טקסט תורני משובש..."
        />
      </section>

      {result && (
        <>
          <section className="results">
            <div className="panel" dir="rtl">
              <h2>טקסט גולמי</h2>
              <pre>{result.rawText}</pre>
            </div>

            <div className="panel" dir="rtl">
              <div className="panel-header">
                <h2>טקסט מנוקה</h2>
                <div className="mini-actions">
                  <button onClick={copyCleanedText}>העתק</button>
                  <button onClick={exportTxt}>יצא TXT</button>
                </div>
              </div>

              <textarea
                dir="rtl"
                className="cleaned-editor"
                value={cleanedText}
                onChange={(event) => setCleanedText(event.target.value)}
              />
            </div>
          </section>

          <section className="suggestions-section" dir="rtl">
            <h2>הצעות לבדיקה</h2>

            {suggestions.length === 0 ? (
              <p>אין הצעות כרגע.</p>
            ) : (
              <div className="suggestions">
                {suggestions.map((suggestion) => (
                  <article key={suggestion.id} className="suggestion">
                    <div className="suggestion-meta">
                      <strong>{suggestion.type}</strong>
                      <span>{Math.round(suggestion.confidence * 100)}%</span>
                    </div>

                    <p>
                      <strong>סיבה:</strong> {suggestion.reason}
                    </p>

                    <div className="suggestion-boxes">
                      <div>
                        <strong>מקור</strong>
                        <pre>{suggestion.original}</pre>
                      </div>
                      <div>
                        <strong>הצעה</strong>
                        <pre>{suggestion.suggested}</pre>
                      </div>
                    </div>

                    <div className="actions">
                      <button onClick={() => approveSuggestion(suggestion)}>אשר</button>
                      <button className="secondary" onClick={() => rejectSuggestion(suggestion.id)}>
                        דחה
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default App;
