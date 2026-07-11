"use client";

import { RawRecord } from "@/lib/types";

interface PreviewTableProps {
  headers: string[];
  rows: RawRecord[];
}

export function PreviewTable({ headers, rows }: PreviewTableProps) {
  return (
    <div className="rounded-lg border border-line overflow-hidden bg-surface">
      <div className="max-h-[420px] overflow-auto">
        <table className="w-full text-sm border-collapse">
          <thead>
            <tr>
              {headers.map((h) => (
                <th
                  key={h}
                  className="sticky-th whitespace-nowrap border-b border-line px-4 py-2 text-left font-mono text-xs uppercase tracking-wide text-ink/70"
                >
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i} className="border-b border-line/60 hover:bg-accent-soft/30">
                {headers.map((h) => (
                  <td key={h} className="whitespace-nowrap px-4 py-2">
                    {row[h] || <span className="text-ink/30">—</span>}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}