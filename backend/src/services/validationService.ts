import {
  CrmLead,
  CRM_STATUS_VALUES,
  DATA_SOURCE_VALUES,
} from "../types/lead";

const FIELDS: (keyof CrmLead)[] = [
  "created_at",
  "name",
  "email",
  "country_code",
  "mobile_without_country_code",
  "company",
  "city",
  "state",
  "country",
  "lead_owner",
  "crm_status",
  "crm_note",
  "data_source",
  "possession_time",
  "description",
];

function asString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function isParsableDate(value: string): boolean {
  if (!value) return false;
  const timestamp = new Date(value).getTime();
  return !Number.isNaN(timestamp);
}

export interface ValidationOutcome {
  lead: CrmLead | null;
  reason?: string;
}

/**
 * Coerces a single AI-extracted object (untyped JSON) into a valid CrmLead,
 * or rejects it with a reason. This is a belt-and-suspenders layer behind
 * the prompt — the AI is instructed to follow these same rules, but the
 * backend never trusts model output blindly.
 */
export function validateExtractedLead(raw: unknown): ValidationOutcome {
  if (typeof raw !== "object" || raw === null) {
    return { lead: null, reason: "AI returned a non-object record" };
  }

  const source = raw as Record<string, unknown>;
  const lead = {} as CrmLead;

  for (const field of FIELDS) {
    lead[field] = asString(source[field]) as never;
  }

  // Enforce closed enum for crm_status; blank out anything unrecognized
  // rather than letting the AI invent new statuses.
  if (lead.crm_status && !CRM_STATUS_VALUES.includes(lead.crm_status as any)) {
    lead.crm_status = "";
  }

  // Enforce closed enum for data_source.
  if (lead.data_source && !DATA_SOURCE_VALUES.includes(lead.data_source as any)) {
    lead.data_source = "";
  }

  // created_at must be usable with `new Date(created_at)` on the client.
  if (lead.created_at && !isParsableDate(lead.created_at)) {
    lead.created_at = "";
  }

  // Required skip rule: no email AND no mobile -> skip entirely.
  if (!lead.email && !lead.mobile_without_country_code) {
    return { lead: null, reason: "No email or mobile number present" };
  }

  // Flatten any accidental newlines so the record stays a single CSV row
  // (per the assignment's "avoid unintended line breaks" requirement).
  for (const field of FIELDS) {
    lead[field] = (lead[field] as string).replace(/\r?\n/g, "\\n") as never;
  }

  return { lead };
}