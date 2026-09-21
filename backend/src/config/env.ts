import dotenv from "dotenv";

dotenv.config();

export const env = {
  port: parseInt(process.env.PORT ?? "8080", 10),
  corsOrigin: process.env.CORS_ORIGIN ?? "http://localhost:3000",

  geminiApiKey: process.env.GEMINI_API_KEY ?? "",
 geminiModel: process.env.GEMINI_MODEL ?? "gemini-3.5-flash",

  batchSize: parseInt(process.env.BATCH_SIZE ?? "15", 10),
  maxRetries: parseInt(process.env.MAX_RETRIES ?? "3", 10),
  retryBaseDelayMs: parseInt(process.env.RETRY_BASE_DELAY_MS ?? "800", 10),
  maxFileSizeMb: parseInt(process.env.MAX_FILE_SIZE_MB ?? "5", 10),

  // Optional: if unset, imports still run but nothing is persisted
  // (see config/db.ts). Set to a MongoDB Atlas connection string to
  // enable saving imported leads.
  mongodbUri: process.env.MONGODB_URI ?? "",
};

/** Called only when a request actually needs the AI — not at server
 * startup — so the server can still boot (and /health can respond) even
 * if the key is missing, but any import attempt fails with a clear error
 * instead of a cryptic 401 from Google's API. */
export function assertAiConfigured(): void {
  if (!env.geminiApiKey) {
    throw new Error(
      "GEMINI_API_KEY is not set. Add it to backend/.env before running imports."
    );
  }
}