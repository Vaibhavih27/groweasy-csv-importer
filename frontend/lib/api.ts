import { ImportProgressEvent, ImportSummary } from "./types";

const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:8080";

export interface ImportCsvOptions {
  onProgress?: (event: Extract<ImportProgressEvent, { type: "progress" }>) => void;
  onBatchError?: (event: Extract<ImportProgressEvent, { type: "batch_error" }>) => void;
}

/**
 * Uploads the confirmed CSV file to the backend and reads back a stream of
 * newline-delimited JSON progress events, resolving with the final
 * ImportSummary once the "result" event arrives.
 */
export async function importCsv(
  file: File,
  options: ImportCsvOptions = {}
): Promise<ImportSummary> {
  const formData = new FormData();
  formData.append("file", file);

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/leads/import`, {
      method: "POST",
      body: formData,
    });
  } catch {
    throw new Error(
      "Could not reach the import server. Please check your connection and try again."
    );
  }

  if (!response.ok || !response.body) {
    let message = `Import failed (HTTP ${response.status})`;
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      /* response wasn't JSON — keep default message */
    }
    throw new Error(message);
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let summary: ImportSummary | null = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split("\n");
    buffer = lines.pop() ?? "";

    for (const line of lines) {
      if (!line.trim()) continue;
      const event: ImportProgressEvent = JSON.parse(line);

      if (event.type === "progress") options.onProgress?.(event);
      else if (event.type === "batch_error") options.onBatchError?.(event);
      else if (event.type === "result") summary = event.data;
      else if (event.type === "error") throw new Error(event.message);
    }
  }

  if (!summary) {
    throw new Error("Import stream ended without a result");
  }
  return summary;
}