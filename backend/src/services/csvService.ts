import { parse } from "csv-parse/sync";
import { RawRecord } from "../types/lead";

export interface ParsedCsv {
  headers: string[];
  rows: RawRecord[];
}

/**
 * Parses any valid CSV buffer into an array of row objects keyed by the
 * CSV's own headers. Makes no assumption about column names, order, or
 * which CRM fields are present — that mapping is the AI extraction
 * layer's job (comes in a later step).
 */
export function parseCsvBuffer(buffer: Buffer): ParsedCsv {
  const records: RawRecord[] = parse(buffer, {
    columns: (headerRow: string[]) => headerRow.map((h) => h.trim()),
    skip_empty_lines: true,
    trim: true,
    relax_column_count: true,
    bom: true,
  });

  const headers = records.length > 0 ? Object.keys(records[0]) : [];

  // Drop rows that are entirely empty (all blank cells) — common in
  // manually created spreadsheets with trailing blank lines.
  const rows = records.filter((row) =>
    Object.values(row).some((value) => value && value.trim().length > 0)
  );

  return { headers, rows };
}

/** Splits rows into fixed-size batches for AI processing (used in a later step). */
export function chunkRows<T>(rows: T[], batchSize: number): T[][] {
  if (batchSize <= 0) return [rows];
  const batches: T[][] = [];
  for (let i = 0; i < rows.length; i += batchSize) {
    batches.push(rows.slice(i, i + batchSize));
  }
  return batches;
}