/**
 * RAG Indexing Script
 *
 * Reads all markdown files from content/, chunks them by heading,
 * generates embeddings via Vercel AI Gateway, and upserts to Pinecone.
 *
 * Usage:
 *   npx tsx scripts/index-content.ts
 *
 * Required env vars:
 *   AI_GATEWAY_API_KEY, PINECONE_API_KEY, PINECONE_INDEX
 */

import fs from "fs";
import path from "path";
import { Pinecone } from "@pinecone-database/pinecone";
import { embedMany } from "ai";
import { createGateway } from "@ai-sdk/gateway";
import matter from "gray-matter";

// --- Config ---
const CONTENT_DIR = path.join(process.cwd(), "content");
const BATCH_SIZE = 50;

// --- Clients ---
const pinecone = new Pinecone({ apiKey: process.env.PINECONE_API_KEY! });
const index = pinecone.index(process.env.PINECONE_INDEX!);
const gateway = createGateway({ apiKey: process.env.AI_GATEWAY_API_KEY });
const embeddingModel = gateway.embeddingModel("openai/text-embedding-3-small");

// --- Types ---
interface Chunk {
  id: string;
  text: string;
  metadata: {
    type: string;
    title: string;
    tags: string[];
    source: string;
    section: string;
    text: string;
  };
}

// --- Functions ---

function getAllMarkdownFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...getAllMarkdownFiles(fullPath));
    } else if (entry.name.endsWith(".md")) {
      files.push(fullPath);
    }
  }
  return files;
}

function chunkFile(filePath: string): Chunk[] {
  const raw = fs.readFileSync(filePath, "utf-8");
  const { data: frontmatter, content } = matter(raw);

  const type = (frontmatter.type as string) || "unknown";
  const title = (frontmatter.title as string) || path.basename(filePath);
  const tags = (frontmatter.tags as string[]) || [];
  const relativePath = path.relative(CONTENT_DIR, filePath);

  const sections = splitByHeadings(content);
  const chunks: Chunk[] = [];

  for (const section of sections) {
    const body = section.body.trim();
    if (!body) continue;

    const id = `${relativePath}#${section.heading || "intro"}`
      .replace(/[^a-zA-Z0-9-_#]/g, "-")
      .toLowerCase();

    const text = `${title}\n\n${section.heading ? `## ${section.heading}\n\n` : ""}${body}`;

    chunks.push({
      id,
      text,
      metadata: {
        type,
        title,
        tags,
        source: relativePath,
        section: section.heading || "intro",
        text,
      },
    });
  }

  return chunks;
}

function splitByHeadings(
  content: string
): { heading: string; body: string }[] {
  const lines = content.split("\n");
  const sections: { heading: string; body: string }[] = [];
  let currentHeading = "";
  let currentBody: string[] = [];

  for (const line of lines) {
    const match = line.match(/^## (.+)/);
    if (match) {
      if (currentBody.length > 0 || currentHeading) {
        sections.push({ heading: currentHeading, body: currentBody.join("\n") });
      }
      currentHeading = match[1];
      currentBody = [];
    } else {
      currentBody.push(line);
    }
  }

  if (currentBody.length > 0 || currentHeading) {
    sections.push({ heading: currentHeading, body: currentBody.join("\n") });
  }

  return sections;
}

async function main() {
  console.log("Reading markdown files from", CONTENT_DIR);

  const files = getAllMarkdownFiles(CONTENT_DIR);
  console.log(`Found ${files.length} markdown files`);

  const allChunks: Chunk[] = [];
  for (const file of files) {
    const chunks = chunkFile(file);
    allChunks.push(...chunks);
    console.log(`  ${path.relative(CONTENT_DIR, file)}: ${chunks.length} chunks`);
  }

  console.log(`\nTotal chunks: ${allChunks.length}`);
  console.log("Generating embeddings via Vercel AI Gateway...");

  // Process in batches
  for (let i = 0; i < allChunks.length; i += BATCH_SIZE) {
    const batch = allChunks.slice(i, i + BATCH_SIZE);
    const texts = batch.map((c) => c.text);

    const { embeddings } = await embedMany({
      model: embeddingModel,
      values: texts,
    });

    const vectors = batch.map((chunk, j) => ({
      id: chunk.id,
      values: embeddings[j],
      metadata: chunk.metadata,
    }));

    await index.upsert({ records: vectors });
    console.log(
      `  Upserted batch ${Math.floor(i / BATCH_SIZE) + 1}/${Math.ceil(allChunks.length / BATCH_SIZE)}`
    );
  }

  console.log("\nDone! All content indexed in Pinecone.");
  console.log("Note: Pinecone index must use dimension 1536 (text-embedding-3-small)");
}

main().catch((err) => {
  console.error("Indexing failed:", err);
  process.exit(1);
});
