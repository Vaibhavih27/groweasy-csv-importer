interface ProgressBarProps {
  processedRows: number;
  totalRows: number;
  currentBatch: number;
  totalBatches: number;
  errors: string[];
}

export function ProgressBar({
  processedRows,
  totalRows,
  currentBatch,
  totalBatches,
  errors,
}: ProgressBarProps) {
  const pct = totalRows > 0 ? Math.round((processedRows / totalRows) * 100) : 0;

  return (
    <div className="rounded-lg border border-line bg-surface p-6">
      <div className="flex items-baseline justify-between">
        <p className="font-display text-lg font-medium">Mapping your leads with AI…</p>
        <p className="font-mono text-sm text-ink/60">{pct}%</p>
      </div>
      <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-accent-soft">
        <div
          className="h-full rounded-full bg-accent transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-2 text-sm text-ink/60">
        Batch {Math.min(currentBatch + 1, totalBatches)} of {totalBatches} · {processedRows}/
        {totalRows} rows processed
      </p>
      {errors.length > 0 && (
        <div className="mt-3 space-y-1 text-sm text-signal-amber">
          {errors.map((e, i) => (
            <p key={i}>⚠ {e} — those rows will be marked skipped, the rest continues.</p>
          ))}
        </div>
      )}
    </div>
  );
}