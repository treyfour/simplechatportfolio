# Simple Chat Portfolio — Project Plan

A minimal UI/UX design portfolio with an inline RAG-powered chatbot, styled after [brianlovin.com](https://brianlovin.com). The primary learning goal is to understand how to effectively shape RAG responses through content structure, chunking strategy, system prompts, and an iterative feedback loop.

---

## Tech Stack

| Layer           | Technology                                      |
|-----------------|-------------------------------------------------|
| Framework       | Next.js 16 (App Router)                          |
| Styling         | Tailwind CSS 4                                   |
| Chat UI         | Vercel AI SDK (`useChat` + `TextStreamTransport`) |
| LLM             | Vercel AI Gateway (`openai/gpt-4o-mini`)         |
| Embeddings      | Vercel AI Gateway (`openai/text-embedding-3-small`) |
| Vector DB       | Pinecone (1536 dimensions)                       |
| Chat Logs       | Vercel Postgres                                  |
| Hosting         | Vercel                                           |

---

## Site Structure

```
/                   → Homepage: intro + inline chat + project cards
/projects/[slug]    → Individual project case study page
/admin              → Protected chat log viewer
```

---

## Homepage Layout

Single-column, max-w-2xl centered. Generous whitespace. Dark/light mode.

```
┌─────────────────────────────────────┐
│  Nav: Name / Logo      Dark/Light   │
├─────────────────────────────────────┤
│                                     │
│  Hi, I'm [Name]                     │
│  A UI/UX designer based in...       │
│                                     │
├─────────────────────────────────────┤
│                                     │
│  Ask me anything...                 │
│  ┌─────────────────────────────┐    │
│  │ Chat history                │    │
│  │ (appears after first ask)   │    │
│  └─────────────────────────────┘    │
│  ┌─────────────────────────────┐    │
│  │ Type a message...       [→] │    │
│  └─────────────────────────────┘    │
│                                     │
├─────────────────────────────────────┤
│                                     │
│  Projects                           │
│  ┌──────────┐  ┌──────────┐        │
│  │ Project 1│  │ Project 2│        │
│  └──────────┘  └──────────┘        │
│                                     │
├─────────────────────────────────────┤
│  Footer: links / contact            │
└─────────────────────────────────────┘
```

---

## RAG Pipeline Architecture

### Indexing (build/deploy time)

```
content/*.md files
    → Read all markdown files
    → Split into chunks (~500 tokens each)
    → Generate embeddings via OpenAI ada-002
    → Upsert to Pinecone with metadata (type, title, tags)
```

### Runtime (chat API route)

```
User question
    → Embed the question (same ada-002 model)
    → Query Pinecone for top 3-5 matching chunks
    → Inject matched chunks into Claude system prompt
    → Claude generates response (friendly, conversational tone)
    → Stream response back to UI via Vercel AI SDK
```

### Key RAG Tuning Levers

- **Chunking strategy** — How you split markdown affects retrieval quality. ~500 tokens per chunk. Experiment with splitting by heading vs. fixed size.
- **System prompt** — Defines the chatbot's personality. Biggest lever for tone control.
- **Retrieval count** — How many chunks to include (3-5). More = more context but potential noise.
- **Metadata filtering** — Tag chunks by type (bio, project, skill) to boost relevance.
- **Personality examples** — Example Q&A pairs in `personality.md` that show Claude how you'd actually answer.

---

## Content Structure

```
content/
├── about.md              ← Bio, background, design philosophy
├── skills.md             ← Tools, methods, expertise
├── personality.md        ← Example Q&A pairs defining your voice
└── projects/
    ├── project-1.md      ← Case study: problem, process, outcome
    └── project-2.md
```

Each file uses frontmatter for metadata:

```markdown
---
type: project
title: "Redesigning X"
tags: [mobile, fintech, figma]
---

## The Problem
...

## My Process
...

## Outcome
...
```

The `personality.md` file contains example Q&A pairs that get retrieved alongside relevant content, giving Claude both *what* to say and *how* to say it:

```markdown
---
type: personality
title: "Voice and tone examples"
---

Q: What's your design process?
A: I usually start by talking to the people who'll actually use
the thing. From there I sketch rough flows before jumping into
any high-fidelity work...
```

---

## Question Logging & Feedback Loop

### What gets logged

| Field              | Purpose                                  |
|--------------------|------------------------------------------|
| `question`         | What the user asked                      |
| `retrieved_chunks` | Which content chunks Pinecone returned   |
| `response`         | What Claude said back                    |
| `timestamp`        | When it happened                         |
| `session_id`       | Group multi-turn conversations           |

Stored in Vercel Postgres. Viewable via a simple `/admin` page.

### The Training Loop

```
1. Deploy site
2. People chat with it
3. Review logs in /admin
4. Identify gaps (unanswered questions, wrong tone, bad retrievals)
5. Update markdown files + re-index to Pinecone
6. Repeat
```

This iterative cycle is the core RAG learning experience.

---

## Project File Structure

```
app/
├── layout.tsx                 ← Root layout, dark/light theme
├── page.tsx                   ← Homepage: intro + chat + projects
├── projects/
│   └── [slug]/
│       └── page.tsx           ← Project case study page
├── admin/
│   └── page.tsx               ← Protected log viewer
└── api/
    └── chat/
        └── route.ts           ← RAG pipeline: embed → retrieve → generate

content/
├── about.md
├── skills.md
├── personality.md
└── projects/
    ├── project-1.md
    └── project-2.md

scripts/
└── index-content.ts           ← Reads markdown, chunks, embeds, upserts to Pinecone

lib/
├── pinecone.ts                ← Pinecone client config
├── embeddings.ts              ← OpenAI embedding helper
├── chunker.ts                 ← Markdown splitting logic
└── db.ts                      ← Vercel Postgres client for logs
```

---

## Build Phases

### Phase 1: Portfolio Shell
- Set up root layout with dark/light mode toggle
- Build homepage with intro section, project cards grid
- Build project detail page (`/projects/[slug]`)
- Style everything Tailwind — minimal, single-column, Brian Lovin inspired
- Use Inter font, generous spacing, subtle hover animations

### Phase 2: Content Authoring
- Create `content/` directory with markdown files
- Write `about.md` — your bio and background
- Write `skills.md` — tools, methods, expertise
- Write 2-3 project case studies with frontmatter
- Write `personality.md` — example Q&A pairs defining your voice

### Phase 3: RAG Indexing Pipeline
- Set up Pinecone index (dimension 1536 for ada-002)
- Build `scripts/index-content.ts`:
  - Read all markdown files from `content/`
  - Parse frontmatter for metadata
  - Split into ~500 token chunks (experiment with heading-based splitting)
  - Generate embeddings via OpenAI ada-002
  - Upsert vectors + metadata to Pinecone
- Run the script to populate your index

### Phase 4: Chat API Route
- Build `app/api/chat/route.ts`:
  - Accept user message
  - Embed the question with ada-002
  - Query Pinecone for top 3-5 matches
  - Construct Claude prompt: system prompt (personality) + retrieved chunks + user question
  - Stream response via Vercel AI SDK
- Craft the system prompt — friendly, conversational, speaks as you

### Phase 5: Chat UI
- Add Vercel AI SDK `useChat` hook to homepage
- Build chat message list (grows upward from input)
- Build input bar with send button
- Handle streaming responses with typing indicator
- Style to match the minimal aesthetic

### Phase 6: Logging
- Set up Vercel Postgres database
- Create `chat_logs` table (question, retrieved_chunks, response, timestamp, session_id)
- Log each conversation turn in the chat API route

### Phase 7: Admin Page
- Build `/admin` page (protect with a simple env-var password or basic auth)
- Display recent chat logs: question, response, chunks used
- Add filtering by date, session
- Highlight questions with low retrieval scores (potential content gaps)

### Phase 8: Tuning & Iteration
- Review logs for gaps — questions the bot couldn't answer well
- Add new content or expand existing markdown files
- Adjust chunking size and strategy
- Refine the system prompt and personality examples
- Re-index and test
- Repeat until the chatbot sounds like you

---

## Services & API Keys Needed

| Service    | Sign Up                          | Free Tier                    |
|------------|----------------------------------|------------------------------|
| Vercel     | vercel.com                       | Hobby plan + $5/mo AI Gateway credits |
| Pinecone   | pinecone.io                      | 100K vectors free            |

Environment variables to configure:

```
AI_GATEWAY_API_KEY=    # Vercel AI Gateway key (covers LLM + embeddings)
PINECONE_API_KEY=
PINECONE_INDEX=
POSTGRES_URL=          # Provided by Vercel Postgres
ADMIN_PASSWORD=
```
