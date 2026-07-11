"use client";

import { useState } from "react";
import { Dropzone } from "@/components/Dropzone";
import { PreviewTable } from "@/components/PreviewTable";
import { ProgressBar } from "@/components/ProgressBar";
import { ResultsTable } from "@/components/ResultsTable";
import { parseCsvForPreview } from "@/lib/csvParser";
import { importCsv } from "@/lib/api";
import { FlowStep, ImportSummary, RawRecord } from "@/lib/types";

export default function Home() {
  const [step, setStep] = useState<FlowStep>("upload");
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [rows, setRows] = useState<RawRecord[]>([]);
  const [error, setError] = useState<string | null>(null);

  const [progress, setProgress] = useState({ processedRows: 0, totalRows: 0, batch: 0, totalBatches: 0 });
  const [batchErrors, setBatchErrors] = useState<string[]>([]);
  const [summary, setSummary] = useState<ImportSummary | null>(null);

  async function handleFileSelected(selected: File) {
    setError(null);
    try {
      const parsed = await parseCsvForPreview(selected);
      if (parsed.rows.length === 0) {
        setError("This CSV has no data rows.");
        return;
      }
      setFile(selected);
      setHeaders(parsed.headers);
      setRows(parsed.rows);
      setStep("preview");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not parse this CSV file.");
    }
  }

  async function handleConfirm() {
    if (!file) return;
    setStep("processing");
    setBatchErrors([]);
    setProgress({ processedRows: 0, totalRows: rows.length, batch: 0, totalBatches: 0 });
    setError(null);

    try {
      const result = await importCsv(file, {
        onProgress: (e) =>
          setProgress({ processedRows: e.processedRows, totalRows: e.totalRows, batch: e.batchIndex, totalBatches: e.totalBatches }),
        onBatchError: (e) =>
          setBatchErrors((prev) => [...prev, `Batch ${e.batchIndex + 1}: ${e.message}`]),
      });
      setSummary(result);
      setStep("results");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Import failed unexpectedly.");
      setStep("preview"); // go back to preview so the user can retry, not stuck on a dead-end
    }
  }

  function handleReset() {
    setStep("upload");
    setFile(null);
    setHeaders([]);
    setRows([]);
    setSummary(null);
    setError(null);
    setBatchErrors([]);
  }

  return (
    <main className="mx-auto max-w-6xl px-6 py-10">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="font-display text-3xl font-semibold text-ink">GrowEasy CSV Importer</h1>
        {step !== "upload" && (
          <button onClick={handleReset} className="rounded-md border border-line px-3 py-1.5 text-sm hover:border-accent/60">
            Start over
          </button>
        )}
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-signal-red/30 bg-signal-red/10 px-4 py-3 text-sm text-signal-red">
          {error}
        </div>
      )}

      {step === "upload" && <Dropzone onFileSelected={handleFileSelected} />}

      {step === "preview" && (
        <div className="space-y-5">
          <p className="text-sm text-ink/70">
            {rows.length} rows detected across {headers.length} columns. No AI processing has run yet —
            review below, then confirm.
          </p>
          <PreviewTable headers={headers} rows={rows} />
          <div className="flex justify-end gap-3">
            <button onClick={handleReset} className="rounded-md border border-line px-4 py-2 text-sm hover:border-accent/60">
              Cancel
            </button>
            <button onClick={handleConfirm} className="rounded-md bg-accent px-5 py-2 text-sm font-medium text-white hover:opacity-90">
              Confirm &amp; run AI import
            </button>
          </div>
        </div>
      )}

      {step === "processing" && (
        <ProgressBar
          processedRows={progress.processedRows}
          totalRows={progress.totalRows}
          currentBatch={progress.batch}
          totalBatches={progress.totalBatches}
          errors={batchErrors}
        />
      )}

      {step === "results" && summary && <ResultsTable summary={summary} />}
    </main>
  );
}