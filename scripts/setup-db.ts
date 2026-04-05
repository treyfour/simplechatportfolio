/**
 * Database Setup Script
 *
 * Creates the chat_logs table in Vercel Postgres.
 *
 * Usage:
 *   npx tsx scripts/setup-db.ts
 *
 * Required env vars:
 *   POSTGRES_URL (provided by Vercel Postgres)
 */

import { ensureChatLogsTable } from "../lib/db";

async function main() {
  console.log("Creating chat_logs table...");
  await ensureChatLogsTable();
  console.log("Done!");
}

main().catch((err) => {
  console.error("Setup failed:", err);
  process.exit(1);
});
