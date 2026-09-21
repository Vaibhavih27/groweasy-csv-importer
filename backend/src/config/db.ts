import mongoose from "mongoose";
import { env } from "./env";

/**
 * Connects to MongoDB once at server startup. If MONGODB_URI is not set,
 * the server still boots (so /health and the AI-import endpoint keep
 * working for anyone who hasn't configured persistence yet) but
 * DB-backed routes will fail with a clear error instead of hanging.
 */
export async function connectDb(): Promise<void> {
  if (!env.mongodbUri) {
    console.warn(
      "[db] MONGODB_URI is not set — persistence is disabled. Imports will still run, but won't be saved."
    );
    return;
  }

  try {
    await mongoose.connect(env.mongodbUri);
    console.log("[db] Connected to MongoDB");
  } catch (err) {
    console.error("[db] Failed to connect to MongoDB:", err);
    // Don't crash the whole server over a DB outage — import/export via
    // Gemini can still work; only the "save/view saved leads" routes
    // will fail until the DB is reachable again.
  }
}

export function isDbConnected(): boolean {
  return mongoose.connection.readyState === 1;
}
