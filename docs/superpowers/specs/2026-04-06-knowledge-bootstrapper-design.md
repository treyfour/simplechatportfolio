# Knowledge Base Bootstrapper — Design Spec

A standalone local Next.js app that interviews a business owner through a structured wizard and multi-turn AI conversation, then generates a `content/*.md` knowledge base for a RAG-powered chat system.

## Context

The existing portfolio chat project (`simplechatportfolio`) uses a RAG pipeline: markdown files in `content/` are chunked by heading, embedded via OpenAI, stored in Pinecone, and retrieved at chat time. Today, those markdown files are hand-written. This tool replaces the manual authoring step with a guided onboarding experience.

**Target user:** A business owner who wants to spin up a personalized AI chat. They have knowledge in their head and possibly an existing website, but no markdown content files.

**Output format:** `content/*.md` files with frontmatter (`type`, `title`, `tags`) matching the existing chunker and indexing script in `simplechatportfolio`.

---

## Architecture

### Tech Stack

| Layer | Technology |
|---|---|
| Framework | Next.js (App Router) |
| Styling | Tailwind CSS |
| LLM | Vercel AI SDK + AI Gateway (`openai/gpt-4o-mini`) |
| State | localStorage (no database) |
| File output | Node `fs` via API route (local only) |

### Pages

| Route | Purpose |
|---|---|
| `/` | Structured wizard — 8 steps, one question per screen |
| `/interview` | Multi-turn AI chat interview — fills gaps from wizard |
| `/generate` | Preview generated files, edit, save to disk |

### API Routes

| Route | Purpose |
|---|---|
| `/api/interview` | Chat endpoint for the AI interviewer. Receives wizard context + message history, streams responses. |
| `/api/generate` | Receives wizard JSON + interview transcript, returns generated markdown files. On confirm, writes to disk. |

### Data Flow

1. **Wizard** stores answers in localStorage as a `WizardData` JSON object
2. **Interview** reads wizard data from localStorage, passes it as system context to `/api/interview`. Full message transcript stored in localStorage as `InterviewData`. Category coverage is tracked by the AI's system prompt internally — not as structured output.
3. **Generate** reads both `WizardData` and `InterviewData` from localStorage. POSTs to `/api/generate`, which returns generated markdown content. User previews, optionally edits, then confirms. On confirm, a second POST writes files to disk. localStorage is cleared.

### File Structure

```
app/
├── layout.tsx                ← Root layout, minimal chrome
├── page.tsx                  ← Wizard (8-step form)
├── interview/
│   └── page.tsx              ← AI chat interview
├── generate/
│   └── page.tsx              ← Preview + save generated files
└── api/
    ├── interview/
    │   └── route.ts          ← Chat endpoint for AI interviewer
    └── generate/
        └── route.ts          ← Markdown generation + file writing

lib/
├── questions.ts              ← Wizard question definitions
├── categories.ts             ← Knowledge categories + gap detection logic
├── generate-content.ts       ← LLM prompt construction for markdown generation
└── types.ts                  ← Shared types (WizardData, InterviewData, etc.)

output/content/               ← Default output directory for generated files
```

---

## Page 1: Wizard (`/`)

### Purpose

Capture the identity layer — the minimum set of differentiated facts about the business that an LLM doesn't already know.

### Questions

8 steps, one question per screen. Progress bar at top. Back/Next navigation.

| Step | Field | Input Type | Prompt |
|---|---|---|---|
| 1 | `businessName` | text | "What's your business name?" |
| 2 | `whatYouDo` | textarea | "Describe your business in one sentence, as you'd tell a friend." |
| 3 | `idealCustomer` | textarea | "Describe your ideal customer like a real person." |
| 4 | `topThreeThings` | 3x textarea | "What are the 3 most important things someone should know about your business?" |
| 5 | `commonQA` | Q textarea + A textarea | "What's the question people ask you most? How do you usually answer it?" |
| 6 | `differentiator` | textarea | "What do you do differently from others in your space?" |
| 7 | `boundaries` | textarea | "What's something people assume you do that you actually don't?" |
| 8 | `voice` | select (casual / professional / friendly-expert) + textarea | "How should your chat sound?" + "Write an example sentence the way you'd actually say it." |

### Behavior

- Each step validates that the field is non-empty before allowing Next
- Back button returns to previous step without losing data
- All answers stored in localStorage under key `wizardData`
- Final step shows a summary of all answers with an "Edit" link per step
- "Start Interview" button navigates to `/interview`

### Design

- Minimal, clean layout matching the portfolio aesthetic
- Single column, max-w-xl centered
- Large, readable question text
- Generous spacing between question and input

---

## Page 2: AI Interview (`/interview`)

### Purpose

Fill gaps the wizard didn't cover. Multi-turn conversation where the AI has read all wizard answers and asks smart follow-ups about missing categories.

### Knowledge Categories

The AI tracks coverage across these categories:

| Category | What it covers | Wizard provides |
|---|---|---|
| `identity` | Name, what you do, location, history | Steps 1-2 |
| `audience` | Who you serve, their problems | Step 3 |
| `offerings` | Products, services, pricing, process | Partially from steps 2, 4 |
| `policies` | Hours, pricing, returns, service area, timelines | Not covered |
| `differentiators` | What makes you unique, approach, values | Step 6 |
| `boundaries` | What you don't do, limitations | Step 7 |
| `voice` | Tone, personality, communication style | Step 8 |

The interview focuses on categories with gaps — primarily `offerings`, `policies`, and deeper `identity` details.

### System Prompt

```
You are an expert knowledge base interviewer helping a business owner capture
everything their AI chat assistant needs to know.

You have their initial answers from an onboarding wizard:
{wizardData as formatted text}

Your job:
1. Start by briefly acknowledging what you know (2-3 sentences, not a full recap)
2. Ask ONE follow-up question at a time about areas not yet covered
3. Focus on: specific products/services, pricing, process/timeline, policies,
   hours, location details, and anything a customer would commonly ask
4. Match the owner's energy — if their wizard answers were casual, be casual
5. After each answer, internally assess which categories still have gaps
6. When all categories have at least one substantive data point, offer to wrap up:
   "I think I have a solid picture of your business. Ready to generate your
   knowledge base, or is there anything else you'd like to add?"

Categories to track: identity, audience, offerings, policies, differentiators,
boundaries, voice

Do NOT:
- Ask about things already well-covered by the wizard
- Ask more than one question at a time
- Be overly formal or corporate
- Continue past 15 exchanges
```

### Behavior

- Page loads, reads `wizardData` from localStorage
- First AI message is generated automatically on mount (no user prompt needed)
- Standard chat interface: message list + input bar
- "Generate Knowledge Base" button always visible in the header, enabled after at least 3 exchanges
- AI naturally offers to wrap up when coverage is sufficient
- When user confirms (via chat or button), navigate to `/generate` with interview transcript stored in localStorage under key `interviewData`

### Interview Data Structure

```typescript
interface InterviewMessage {
  role: "assistant" | "user";
  content: string;
}

interface InterviewData {
  messages: InterviewMessage[];
  completedAt: string; // ISO timestamp
}
```

Note: Category tracking (which topics have been covered) happens inside the AI's reasoning via the system prompt. It is not extracted as structured data. The generation step receives the raw transcript and categorizes content itself.

### Exit Conditions

1. AI determines all categories have coverage and user confirms
2. User clicks "Generate Knowledge Base" button at any time
3. Hard cap: after 15 AI questions, AI wraps up regardless

---

## Page 3: Generate & Preview (`/generate`)

### Purpose

Transform wizard + interview data into markdown files, show a preview, let the user edit, and save to disk.

### Generation Process

1. Page loads, reads `wizardData` and `interviewData` from localStorage
2. POSTs both to `/api/generate`
3. API route constructs a prompt for the LLM:

```
You are a technical content generator. Given a business owner's onboarding
wizard answers and interview transcript, generate markdown files for a
RAG-powered chat system.

Wizard data:
{wizardData}

Interview transcript:
{interviewData.messages}

Generate the following files. Each file must have YAML frontmatter with
type, title, and tags fields. Each ## section should be a self-contained
answer to one type of question a customer might ask.

Rules:
- Use the owner's exact words and phrasing when possible — don't paraphrase
  into corporate speak
- Start each file with a brief line that includes the business name (context
  prefix for retrieval)
- For personality.md, convert interview exchanges into Q&A pairs that
  demonstrate the owner's voice
- Each ## section = one retrieval unit = one plausible customer question
- If information is thin for a category, write what you have — don't pad

Files to generate:
1. about.md (type: bio) — who they are, what they do, background
2. offerings.md (type: offerings) — products, services, what they provide
3. policies.md (type: policies) — pricing, hours, timelines, boundaries
4. differentiators.md (type: differentiator) — what makes them different
5. personality.md (type: personality) — Q&A pairs showing voice and tone
6. skills.md (type: skill) — tools, methods, expertise (if discussed)

Return as JSON: { files: [{ filename, content }] }
```

4. LLM returns structured JSON with file contents
5. UI renders a tabbed preview — one tab per file, with markdown rendered

### Preview UI

- Tab bar with one tab per generated file
- Each tab shows the rendered markdown content
- "Edit" button per file opens an inline textarea with the raw markdown
- "Save & Done" button at the bottom

### Save Process

1. User clicks "Save & Done"
2. POST to `/api/generate` with action `write`, file contents, and output path
3. API route writes each file to `{outputDir}/content/{filename}`
4. Output directory defaults to `./output/content/` — configurable via a path input
5. Success screen: "Knowledge base generated! Files written to: [path]"
6. Shows reminder: "Run `npx tsx scripts/index-content.ts` to index into Pinecone"
7. Clears localStorage

---

## Scope Boundaries

**In scope:**
- Wizard with 8 questions
- Multi-turn AI interview with coverage tracking
- Markdown generation matching existing `content/*.md` format
- File preview with edit capability
- Save to disk via API route

**Out of scope (future iterations):**
- Auto-running the Pinecone indexing script
- Importing from existing website URLs
- Multiple output format adapters
- User accounts or persistence beyond localStorage
- Deployment / hosted version
- Direct Pinecone integration from this tool

---

## Environment Variables

```
AI_GATEWAY_API_KEY=    # Same Vercel AI Gateway key used in portfolio chat
```

Single env var. No database, no Pinecone connection needed for this tool.
