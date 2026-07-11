import { GoogleGenerativeAI } from "@google/generative-ai";
import { env } from "../config/env";
import { RawRecord } from "../types/lead";

const CRM_SCHEMA_DESCRIPTION = `
Return a JSON array with exactly one object per input record, in the same order.
Each object must have exactly these keys (use "" for anything you cannot determine):

- created_at: lead creation date/time. Must be a string parseable by JavaScript's
  \`new Date(created_at)\`. Prefer ISO-like "YYYY-MM-DD HH:mm:ss" or "YYYY-MM-DD".
- name: the lead's full name.
- email: the lead's primary email address (first one seen).
- country_code: phone country code including "+", e.g. "+91". Default to "+91" if a
  10-digit Indian mobile number is present with no explicit country code.
- mobile_without_country_code: the phone number digits only, without the country code.
- company: company / organisation name, if any.
- city: city name.
- state: state / region name.
- country: country name.
- lead_owner: the salesperson/agent/owner assigned to this lead, if any (often an
  email or name in a column like "assigned to", "owner", "agent").
- crm_status: MUST be exactly one of these four values, or "" if none apply confidently:
  GOOD_LEAD_FOLLOW_UP, DID_NOT_CONNECT, BAD_LEAD, SALE_DONE
  Infer this from any status/stage/disposition/remark column using your judgement
  (e.g. "interested", "call back" -> GOOD_LEAD_FOLLOW_UP; "not reachable", "no answer"
  -> DID_NOT_CONNECT; "not interested", "spam", "invalid" -> BAD_LEAD; "closed", "won",
  "converted", "booked" -> SALE_DONE).
- crm_note: remarks, follow-up notes, extra comments, PLUS any secondary/extra email
  addresses or phone numbers beyond the first one, appended here.
- data_source: MUST be exactly one of these five values, or "" if none match confidently:
  leads_on_demand, meridian_tower, eden_park, varah_swamy, sarjapur_plots
  Only set this if a campaign/project/source column clearly names one of these
  (case-insensitive, partial matches count, e.g. "Eden Park Phase 2" -> eden_park).
  Never invent a value outside this list.
- possession_time: property possession timeline/date, if the dataset is real-estate related.
- description: any other useful free-text description that doesn't fit elsewhere.

Rules:
1. If a record has multiple emails, use the first as "email" and append the rest to "crm_note".
2. If a record has multiple phone numbers, use the first as "mobile_without_country_code" and
   append the rest to "crm_note".
3. Never fabricate data. Leave fields "" when the source row has nothing relevant.
4. Do not include any field, explanation, or markdown fencing outside the JSON array.
`;

function buildPrompt(headers: string[], batch: RawRecord[]): string {
  return [
    "You are a data-mapping engine for a real-estate/sales CRM called GrowEasy.",
    "You will receive CSV rows exported from many different tools (Facebook Lead Ads,",
    "Google Ads, Excel sheets, real-estate CRMs, marketing agency reports, manual sheets).",
    "Column names, order, casing, and language vary between exports. Map each row's",
    "available fields into the fixed GrowEasy CRM schema below using your best judgement",
    "about what each column semantically represents, even if the header name is ambiguous,",
    "abbreviated, or in a different convention (e.g. 'Full Name', 'lead_name', 'Contact Name'",
    "all mean 'name'; 'Phone', 'Mobile', 'WhatsApp Number' all mean the phone field).",
    "",
    `CSV headers in this batch: ${JSON.stringify(headers)}`,
    "",
    CRM_SCHEMA_DESCRIPTION,
    "",
    "Input records (JSON array, same order must be preserved in your output):",
    JSON.stringify(batch),
  ].join("\n");
}

function extractJsonArray(text: string): unknown[] {
  // Models sometimes wrap JSON in ```json fences despite instructions; strip defensively.
  const cleaned = text.replace(/```json|```/g, "").trim();
  const parsed = JSON.parse(cleaned);
  if (!Array.isArray(parsed)) {
    throw new Error("Model response was not a JSON array");
  }
  return parsed;
}
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
/**
 * Sends one batch of raw CSV rows to Gemini and returns the raw (untyped)
 * JSON objects it produces, one per input row.
 */
export async function extractBatchWithAi(
  headers: string[],
  batch: RawRecord[]
): Promise<unknown[]> {
  const genAI = new GoogleGenerativeAI(env.geminiApiKey);
  const model = genAI.getGenerativeModel({
    model: env.geminiModel,
    generationConfig: {
      responseMimeType: "application/json",
      temperature: 0.1,
    },
  });

  const prompt = buildPrompt(headers, batch);
  let lastError: Error | null = null;

  for (let attempt = 0; attempt <= env.maxRetries; attempt++) {
    try {
      const result = await model.generateContent(prompt);
      const text = result.response.text();
      const parsed = extractJsonArray(text);

      if (parsed.length !== batch.length) {
        throw new Error(
          `AI returned ${parsed.length} records for a batch of ${batch.length}`
        );
      }
      return parsed; // success — return immediately, skip the retry loop
    } catch (err) {
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(
        `[aiService] Batch attempt ${attempt + 1}/${env.maxRetries + 1} failed: ${lastError.message}`
      );
      if (attempt < env.maxRetries) {
        await sleep(env.retryBaseDelayMs * 2 ** attempt);
      }
    }
  }

  // All attempts exhausted — bubble up so the caller can mark this batch as skipped.
  throw lastError ?? new Error("Unknown AI extraction failure");
}