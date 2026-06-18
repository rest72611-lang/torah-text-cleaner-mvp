import { useMemo, useState } from "react";
import { cleanText } from "./cleaner/cleanText";
import { CleanTextResult, TextSuggestion } from "./cleaner/types";
import { TorahSample, torahSamples } from "./samples/torahSamples";

type BatchReport = {
  total: number;
  nonEmptyCleaned: number;
  withSuggestions: number;
  samples: Array<{
    title: string;
    suggestionCount: number;
  }>;
};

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
    const sampleResults = torahSamples.map((sample) => ({
      sample,
      result: cleanText(sample.raw),
    }));

    setBatchReport({
      total: sampleResults.length,
      nonEmptyCleaned: sampleResults.filter((item) => item.result.cleanedText.trim().length > 0).length,
      withSuggestions: sampleResults.filter((item) => item.result.suggestions.length > 0).length,
      samples: sampleResults.map((item) => ({
        title: item.sample.title,
        suggestionCount: item.result.suggestions.length,
      })),
    });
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
    alert("הטקסט הנקי הועתק");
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
            בדוק את כל הדוגמאות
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
        <section className="batch-report" dir="rtl">
          <div>
            <strong>סה״כ דוגמאות</strong>
            <span>{batchReport.total}</span>
          </div>
          <div>
            <strong>טקסט נקי לא ריק</strong>
            <span>{batchReport.nonEmptyCleaned}</span>
          </div>
          <div>
            <strong>עם הצעות</strong>
            <span>{batchReport.withSuggestions}</span>
          </div>

          <ul>
            {batchReport.samples.map((sample) => (
              <li key={sample.title}>
                {sample.title}: {sample.suggestionCount} הצעות
              </li>
            ))}
          </ul>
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
