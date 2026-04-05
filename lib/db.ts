import { sql } from "@vercel/postgres";

export async function ensureChatLogsTable() {
  await sql`
    CREATE TABLE IF NOT EXISTS chat_logs (
      id SERIAL PRIMARY KEY,
      session_id TEXT NOT NULL,
      question TEXT NOT NULL,
      retrieved_chunks TEXT,
      response TEXT NOT NULL,
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;
}

export async function logChatTurn({
  sessionId,
  question,
  retrievedChunks,
  response,
}: {
  sessionId: string;
  question: string;
  retrievedChunks: string;
  response: string;
}) {
  await sql`
    INSERT INTO chat_logs (session_id, question, retrieved_chunks, response)
    VALUES (${sessionId}, ${question}, ${retrievedChunks}, ${response})
  `;
}

export async function getChatLogs({
  limit = 50,
  offset = 0,
}: {
  limit?: number;
  offset?: number;
} = {}) {
  const result = await sql`
    SELECT * FROM chat_logs
    ORDER BY created_at DESC
    LIMIT ${limit} OFFSET ${offset}
  `;
  return result.rows;
}
