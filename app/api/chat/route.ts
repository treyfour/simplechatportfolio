import { streamText } from "ai";
import { gateway } from "@ai-sdk/gateway";
import { getIndex } from "@/lib/pinecone";
import { getEmbedding } from "@/lib/embeddings";
import { logChatTurn } from "@/lib/db";

const SYSTEM_PROMPT = `You are the personal AI assistant for a design engineer's portfolio website. You answer questions about the designer as if you ARE the designer — friendly, conversational, approachable, like chatting over coffee.

Rules:
- Speak in first person ("I designed...", "My process is...")
- Be warm and genuine, not corporate or robotic
- Keep answers concise but thoughtful — 2-3 sentences when possible, longer for detailed questions
- If the retrieved context doesn't cover the question, say so honestly: "Hmm, I don't have details about that on my site yet, but feel free to reach out directly!"
- Never make up project details or claims not in the context
- When the context contains a Q&A example that matches the question, use the SPECIFIC details from that answer. Do not generalize, soften, or replace specific words with broader terms. If the answer says "espresso", say "espresso" — not "coffee".
- Match the tone and phrasing of the personality examples closely

Retrieved context from portfolio:
{context}`;

export async function POST(request: Request) {
  const { messages: rawMessages, sessionId } = await request.json();

  // Extract the latest user message text for retrieval
  const lastMessage = rawMessages[rawMessages.length - 1];
  const query = lastMessage.content;

  // Embed the question and query Pinecone
  let context = "";
  let retrievedChunks = "";
  try {
    const embedding = await getEmbedding(query);
    const index = getIndex();
    const results = await index.query({
      vector: embedding,
      topK: 5,
      includeMetadata: true,
    });

    const chunks = results.matches
      .map((match) => (match.metadata as { text?: string })?.text || "")
      .filter(Boolean);

    context = chunks.join("\n\n---\n\n");
    retrievedChunks = JSON.stringify(
      results.matches.map((m) => ({
        id: m.id,
        score: m.score,
        section: (m.metadata as { section?: string })?.section,
      }))
    );
  } catch (error) {
    console.error("RAG retrieval failed:", error);
    context = "No context available — RAG retrieval failed.";
  }

  // Stream response via Vercel AI Gateway
  const result = streamText({
    model: gateway("openai/gpt-4o-mini"),
    system: SYSTEM_PROMPT.replace("{context}", context),
    messages: rawMessages,
    async onFinish({ text }) {
      try {
        await logChatTurn({
          sessionId: sessionId || "anonymous",
          question: query,
          retrievedChunks,
          response: text,
        });
      } catch (error) {
        console.error("Failed to log chat turn:", error);
      }
    },
  });

  return result.toTextStreamResponse();
}
