import Papa from "papaparse";
import { RawRecord } from "./types";

export interface ParsedCsvPreview {
  headers: string[];
  rows: RawRecord[];
}

/** Parses a CSV file entirely on the client for the preview step. No data
 * leaves the browser here, and no AI processing happens — this exists
 * purely so the user can review the upload before confirming (per the
 * assignment: "No AI processing should happen yet" at the preview step). */
export function parseCsvForPreview(file: File): Promise<ParsedCsvPreview> {
  return new Promise((resolve, reject) => {
    Papa.parse<RawRecord>(file, {
      header: true,
      skipEmptyLines: true,
      transformHeader: (h) => h.trim(),
      complete: (result) => {
        const headers = result.meta.fields ?? [];
        const rows = result.data.filter((row) =>
          Object.values(row).some((v) => v && String(v).trim().length > 0)
        );
        resolve({ headers, rows });
      },
      error: (err) => reject(err),
    });
  });
}