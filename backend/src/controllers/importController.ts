import { randomUUID } from "crypto";
import { Request, Response } from "express";
import { assertAiConfigured, env } from "../config/env";
import { isDbConnected } from "../config/db";
import { LeadModel } from "../models/Lead";
import { chunkRows, parseCsvBuffer } from "../services/csvService";
import { extractBatchWithAi } from "../services/aiService";
import { validateExtractedLead } from "../services/validationService";
import { HttpError } from "../middleware/errorHandler";
import {
  CrmLead,
  ImportProgressEvent,
  ImportSummary,
  RawRecord,
  SkippedRecord,
} from "../types/lead";

function writeEvent(res: Response, event: ImportProgressEvent) {
  res.write(JSON.stringify(event) + "\n");
}

/**
 * POST /api/leads/import
 * Accepts a multipart CSV upload, parses it, sends rows to Gemini in
 * batches, and streams newline-delimited JSON progress events followed by
 * a final `result` event containing the full ImportSummary.
 */
export async function handleImport(req: Request, res: Response): Promise<void> {
  if (!req.file) {
    throw new HttpError(400, "No CSV file was uploaded (expected field name 'file')");
  }
  assertAiConfigured();

  const { headers, rows } = parseCsvBuffer(req.file.buffer);
  if (rows.length === 0) {
    throw new HttpError(400, "The CSV file has no data rows");
  }

  // Streaming NDJSON response so the frontend can show live batch progress.
  res.writeHead(200, {
    "Content-Type": "application/x-ndjson",
    "Cache-Control": "no-cache",
    "Transfer-Encoding": "chunked",
  });

  const batches = chunkRows<RawRecord>(rows, env.batchSize);
  const imported: CrmLead[] = [];
  const skipped: SkippedRecord[] = [];
  let processedRows = 0;

  for (let i = 0; i < batches.length; i++) {
    const batch = batches[i];
    try {
      const aiResults = await extractBatchWithAi(headers, batch);

      aiResults.forEach((raw, idx) => {
        const rowIndex = processedRows + idx;
        const outcome = validateExtractedLead(raw);
        if (outcome.lead) {
          imported.push(outcome.lead);
        } else {
          skipped.push({
            row: batch[idx],
            reason: outcome.reason ?? "Record failed validation",
            rowIndex,
          });
        }
      });
    } catch (err) {
      // A whole batch failed even after retries inside extractBatchWithAi —
      // skip every row in it rather than failing the entire import.
      const message = err instanceof Error ? err.message : "AI extraction failed";
      writeEvent(res, { type: "batch_error", batchIndex: i, message });
      batch.forEach((row, idx) => {
        skipped.push({
          row,
          reason: `Batch processing error: ${message}`,
          rowIndex: processedRows + idx,
        });
      });
    }

    processedRows += batch.length;
    writeEvent(res, {
      type: "progress",
      batchIndex: i,
      totalBatches: batches.length,
      processedRows,
      totalRows: rows.length,
    });
  }

  // Persist successfully-imported leads, if a database is configured.
  // This never blocks or fails the response the user already saw — if
  // saving fails, we log it and still report the in-memory summary,
  // since the AI-mapping result itself is still valid and usable.
  let persisted = false;
  if (imported.length > 0 && isDbConnected()) {
    const importBatchId = randomUUID();
    try {
      await LeadModel.insertMany(
        imported.map((lead) => ({ ...lead, importBatchId }))
      );
      persisted = true;
    } catch (err) {
      console.error("[importController] Failed to save leads to MongoDB:", err);
    }
  }

  const summary: ImportSummary = {
    totalRows: rows.length,
    totalImported: imported.length,
    totalSkipped: skipped.length,
    imported,
    skipped,
  };

  writeEvent(res, { type: "result", data: summary, persisted });
  res.end();
}

/**
 * GET /api/leads
 * Returns previously imported leads from MongoDB, most recent first.
 * Requires MONGODB_URI to be configured; otherwise responds 503 so the
 * frontend can distinguish "no leads yet" from "persistence not set up".
 */
export async function listLeads(_req: Request, res: Response): Promise<void> {
  if (!isDbConnected()) {
    throw new HttpError(
      503,
      "Database is not connected. Set MONGODB_URI to enable saved-lead history."
    );
  }
  const leads = await LeadModel.find().sort({ importedAt: -1 }).limit(500).lean();
  res.json({ count: leads.length, leads });
}