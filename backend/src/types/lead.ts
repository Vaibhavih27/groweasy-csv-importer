export const CRM_STATUS_VALUES = [
  "GOOD_LEAD_FOLLOW_UP",
  "DID_NOT_CONNECT",
  "BAD_LEAD",
  "SALE_DONE",
] as const;
export type CrmStatus = (typeof CRM_STATUS_VALUES)[number];

export const DATA_SOURCE_VALUES = [
  "leads_on_demand",
  "meridian_tower",
  "eden_park",
  "varah_swamy",
  "sarjapur_plots",
] as const;
export type DataSource = (typeof DATA_SOURCE_VALUES)[number];

/** A single row from the uploaded CSV. Headers are unknown ahead of time —
 * this is intentionally loose because the whole point of the assignment
 * is that we don't assume fixed column names. */
export type RawRecord = Record<string, string>;

/** The normalized GrowEasy CRM lead shape — this is what every CSV row,
 * regardless of source, gets mapped into. */
export interface CrmLead {
  created_at: string;
  name: string;
  email: string;
  country_code: string;
  mobile_without_country_code: string;
  company: string;
  city: string;
  state: string;
  country: string;
  lead_owner: string;
  crm_status: CrmStatus | "";
  crm_note: string;
  data_source: DataSource | "";
  possession_time: string;
  description: string;
}

/** A row that was rejected — we keep the original raw row plus a reason,
 * so the frontend can show the user *why* something was skipped rather
 * than just a count. */
export interface SkippedRecord {
  row: RawRecord;
  reason: string;
  rowIndex: number;
}

/** What the import API ultimately returns. */
export interface ImportSummary {
  totalRows: number;
  totalImported: number;
  totalSkipped: number;
  imported: CrmLead[];
  skipped: SkippedRecord[];
}
export interface SkippedRecord {
  row: RawRecord;
  reason: string;
  rowIndex: number;
}

/** Progress events streamed to the client as newline-delimited JSON. */
export type ImportProgressEvent =
  | { type: "progress"; batchIndex: number; totalBatches: number; processedRows: number; totalRows: number }
  | { type: "batch_error"; batchIndex: number; message: string }
  | { type: "result"; data: ImportSummary; persisted: boolean }
  | { type: "error"; message: string };