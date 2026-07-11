"use client";

import { useState } from "react";
import { CrmLead, ImportSummary } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

const CRM_COLUMNS: (keyof CrmLead)[] = [
  "created_at", "name", "email", "country_code", "mobile_without_country_code",
  "company", "city", "state", "country", "lead_owner",
  "crm_status", "data_source", "possession_time", "crm_note", "description",
];

function Cell({ field, lead }: { field: keyof CrmLead; lead: CrmLead }) {
  if (field === "crm_status") return <StatusBadge status={lead.crm_status} />;
  const value = lead[field];
  return <span className="whitespace-nowrap">{value || <span className="text-ink/30">—</span>}</span>;
}

export function ResultsTable({ summary }: { summary: ImportSummary }) {
  const [tab, setTab] = useState<"imported" | "skipped">("imported");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        <div className="rounded-lg border border-line bg-surface px-5 py-4">
          <p className="text-xs uppercase tracking-wide text-ink/60 font-mono">Total rows</p>
          <p className="mt-1 font-display text-3xl font-semibold">{summary.totalRows}</p>
        </div>
        <div className="rounded-lg border border-line bg-surface px-5 py-4">
          <p className="text-xs uppercase tracking-wide text-ink/60 font-mono">Imported</p>
          <p className="mt-1 font-display text-3xl font-semibold text-accent">{summary.totalImported}</p>
        </div>
        <div className="rounded-lg border border-line bg-surface px-5 py-4">
          <p className="text-xs uppercase tracking-wide text-ink/60 font-mono">Skipped</p>
          <p className="mt-1 font-display text-3xl font-semibold text-signal-amber">{summary.totalSkipped}</p>
        </div>
        <div className="rounded-lg border border-line bg-surface px-5 py-4">
          <p className="text-xs uppercase tracking-wide text-ink/60 font-mono">Success rate</p>
          <p className="mt-1 font-display text-3xl font-semibold">
            {summary.totalRows > 0 ? `${Math.round((summary.totalImported / summary.totalRows) * 100)}%` : "—"}
          </p>
        </div>
      </div>

      <div className="flex gap-2 border-b border-line">
        <button
          onClick={() => setTab("imported")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            tab === "imported" ? "border-accent text-accent" : "border-transparent text-ink/60"
          }`}
        >
          Imported ({summary.totalImported})
        </button>
        <button
          onClick={() => setTab("skipped")}
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px ${
            tab === "skipped" ? "border-accent text-accent" : "border-transparent text-ink/60"
          }`}
        >
          Skipped ({summary.totalSkipped})
        </button>
      </div>

      {tab === "imported" ? (
        <div className="rounded-lg border border-line bg-surface overflow-auto max-h-[480px]">
          <table className="w-full min-w-[1400px] text-sm border-collapse">
            <thead>
              <tr>
                {CRM_COLUMNS.map((col) => (
                  <th key={col} className="sticky-th whitespace-nowrap border-b border-line px-4 py-2 text-left font-mono text-xs uppercase tracking-wide text-ink/70">
                    {col}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {summary.imported.map((lead, i) => (
                <tr key={i} className="border-b border-line/60 hover:bg-accent-soft/30">
                  {CRM_COLUMNS.map((col) => (
                    <td key={col} className="px-4 py-2"><Cell field={col} lead={lead} /></td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="rounded-lg border border-line bg-surface overflow-auto max-h-[480px]">
          <table className="w-full text-sm border-collapse">
            <thead>
              <tr>
                <th className="sticky-th border-b border-line px-4 py-2 text-left font-mono text-xs uppercase tracking-wide text-ink/70">Row #</th>
                <th className="sticky-th border-b border-line px-4 py-2 text-left font-mono text-xs uppercase tracking-wide text-ink/70">Reason</th>
                <th className="sticky-th border-b border-line px-4 py-2 text-left font-mono text-xs uppercase tracking-wide text-ink/70">Raw row</th>
              </tr>
            </thead>
            <tbody>
              {summary.skipped.map((s, i) => (
                <tr key={i} className="border-b border-line/60 hover:bg-accent-soft/30 align-top">
                  <td className="px-4 py-2 font-mono">{s.rowIndex + 1}</td>
                  <td className="px-4 py-2 text-signal-red">{s.reason}</td>
                  <td className="px-4 py-2 font-mono text-xs text-ink/70 max-w-[500px] truncate">
                    {JSON.stringify(s.row)}
                  </td>
                </tr>
              ))}
              {summary.skipped.length === 0 && (
                <tr><td colSpan={3} className="px-4 py-6 text-center text-ink/50">
                  Nothing was skipped — every row had an email or mobile number.
                </td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}