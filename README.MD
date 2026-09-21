# GrowEasy — AI-Powered CSV Lead Importer

Upload any CSV export (Facebook Lead Ads, Google Ads, Excel sheets, real-estate CRM exports, manually created sheets — any column layout) and this app uses Gemini to intelligently map it into GrowEasy's fixed CRM lead schema.

**Live app:** https://groweasy-csv-importer-is4w.vercel.app
**Backend API:** https://groweasy-csv-importer-64zm.onrender.com

## Recent updates

- Added MongoDB persistence — imported leads are now saved (see [Data persistence](#data-persistence)) instead of being discarded after each request.
- Added the `.env.example` file for the backend, which was missing from earlier commits.

## How it works

1. **Upload** — drag & drop or browse for a `.csv` file.
2. **Preview** — the file is parsed entirely in the browser (no AI, no network call yet) and shown in a scrollable, sticky-header table so you can review it.
3. **Confirm** — only on clicking "Confirm & run AI import" does the file get sent to the backend.
4. **AI mapping** — the backend batches the rows and sends each batch to Gemini with a prompt describing the GrowEasy CRM schema and its business rules (allowed status/source enums, skip conditions, multi-email/phone handling). Progress streams back to the frontend live.
5. **Result** — a summary (total/imported/skipped) plus two tables: successfully mapped leads, and skipped rows with the reason each was skipped.

## Tech stack

- **Frontend:** Next.js (App Router), TypeScript, Tailwind CSS, PapaParse
- **Backend:** Node.js, Express, TypeScript, `csv-parse`, Multer, Mongoose
- **Database:** MongoDB (optional — see [Data persistence](#data-persistence))
- **AI:** Google Gemini (`gemini-3.5-flash` by default — configurable via env var)

## Architecture notes

- **Services vs. controllers (backend):** business logic (CSV parsing, AI prompting, validation) lives in framework-agnostic `services/`; `controllers/` only handle HTTP request/response and orchestration. This keeps the AI-prompting and validation logic testable independent of Express.
- **Streaming responses:** the import endpoint streams newline-delimited JSON (NDJSON) progress events as each AI batch completes, rather than blocking until the whole file is processed — this powers the live progress bar on the frontend.
- **Validation is never trust-based:** even though the AI prompt specifies the exact enum values and skip rules, `validationService.ts` re-validates every field server-side and silently corrects/blanks anything the model gets wrong, rather than trusting model output as if it were already-validated data.
- **Batch-level fault isolation:** if one AI batch fails even after retries, only the rows in that batch are marked "skipped" — the rest of the import continues rather than failing the whole request.

## Data persistence

Imported leads are saved to MongoDB when `MONGODB_URI` is configured:

- Every successfully-validated lead from an import run is written to a `leads` collection via `LeadModel.insertMany`, tagged with a shared `importBatchId` so all leads from one CSV upload can be traced back together.
- Persistence is best-effort and non-blocking: if the database is unreachable or the write fails, the import itself still succeeds and the AI-mapped summary is still returned to the user — only the "was this saved" flag (`persisted: false` in the final NDJSON event) reflects the failure. A working import should never be lost just because the database had a bad moment.
- If `MONGODB_URI` is left unset, the app falls back to its original stateless behavior (imports run and return results, nothing is saved) — the server logs a warning at startup instead of crashing.
- `GET /api/leads` returns the 500 most recently imported leads, newest first. It responds `503` if no database is connected, so the frontend can distinguish "no leads yet" from "persistence isn't set up."

## Local setup

### Prerequisites
- Node.js 18+
- A Gemini API key from [Google AI Studio](https://aistudio.google.com/apikey)

### Backend
\`\`\`bash
cd backend
npm install
cp .env.example .env   # then edit .env and add your GEMINI_API_KEY (and optionally MONGODB_URI)
npm run dev
\`\`\`
Runs on `http://localhost:8080`. Check `http://localhost:8080/health`. Leads persist only if `MONGODB_URI` is set — see [Data persistence](#data-persistence).

### Frontend
\`\`\`bash
cd frontend
npm install
cp .env.local.example .env.local   # defaults to http://localhost:8080, edit if needed
npm run dev
\`\`\`
Runs on `http://localhost:3000`.

## Known limitations / possible improvements

- No UI yet for browsing saved leads (`GET /api/leads` exists but the frontend doesn't call it) — a "history" page is a natural next step now that persistence exists.
- File type validation relies on extension + reported MIME type rather than deep content-sniffing.
- Multer 1.x is used for broad compatibility with common Express examples; Multer 2.x has security patches worth adopting in a real production deployment.
- Currently supports CSV only, per the assignment scope (not `.xlsx`).

## Author

Vaibhavi Hatture — submitted for the Software Developer (Full-Time) position at GrowEasy.