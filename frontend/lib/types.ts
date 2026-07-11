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

export type RawRecord = Record<string, string>;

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

export interface SkippedRecord {
  row: RawRecord;
  reason: string;
  rowIndex: number;
}

export interface ImportSummary {
  totalRows: number;
  totalImported: number;
  totalSkipped: number;
  imported: CrmLead[];
  skipped: SkippedRecord[];
}

/** Progress events streamed from the backend as newline-delimited JSON. */
export type ImportProgressEvent =
  | { type: "progress"; batchIndex: number; totalBatches: number; processedRows: number; totalRows: number }
  | { type: "batch_error"; batchIndex: number; message: string }
  | { type: "result"; data: ImportSummary }
  | { type: "error"; message: string };

/** Which screen of the upload → preview → confirm → results flow we're on. */
export type FlowStep = "upload" | "preview" | "processing" | "results";