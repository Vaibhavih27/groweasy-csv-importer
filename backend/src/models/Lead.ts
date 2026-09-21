import { Schema, model, Document } from "mongoose";
import { CRM_STATUS_VALUES, DATA_SOURCE_VALUES, CrmLead } from "../types/lead";

/**
 * Persisted version of a CrmLead. Mirrors the in-memory shape used during
 * import (see types/lead.ts) plus bookkeeping fields (importBatchId,
 * createdAt) so leads from different import runs can be told apart.
 */
export interface LeadDocument extends CrmLead, Document {
  importBatchId: string;
  importedAt: Date;
}

const LeadSchema = new Schema<LeadDocument>({
  created_at: { type: String, default: "" },
  name: { type: String, default: "" },
  email: { type: String, default: "", index: true },
  country_code: { type: String, default: "" },
  mobile_without_country_code: { type: String, default: "" },
  company: { type: String, default: "" },
  city: { type: String, default: "" },
  state: { type: String, default: "" },
  country: { type: String, default: "" },
  lead_owner: { type: String, default: "" },
  crm_status: { type: String, enum: [...CRM_STATUS_VALUES, ""], default: "" },
  crm_note: { type: String, default: "" },
  data_source: { type: String, enum: [...DATA_SOURCE_VALUES, ""], default: "" },
  possession_time: { type: String, default: "" },
  description: { type: String, default: "" },

  // Every leads from the same CSV upload share one importBatchId, so the
  // frontend can later ask "show me leads from import X" if needed.
  importBatchId: { type: String, required: true, index: true },
  importedAt: { type: Date, default: () => new Date() },
});

export const LeadModel = model<LeadDocument>("Lead", LeadSchema);
