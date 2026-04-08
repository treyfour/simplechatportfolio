# RAG & Agentic Systems — Learning Plan

A concept-and-build learning plan for understanding how RAG systems work from bootstrapping through continuous improvement, and eventually into agentic tool-use. Each section pairs **what to learn** with **what to build** on top of your existing portfolio chat project.

---

## The Big Picture: What You're Actually Building

Your vision: a product where a business owner can spin up a personalized AI chat that knows their business, gets smarter over time through a combination of owner curation and automated learning, and eventually takes actions on their behalf.

This breaks down into 5 learning areas, each building on the last:

```
1. Bootstrapping     → What's the minimum data to get a useful chat?
2. Knowledge Design  → How do you structure content so retrieval works well?
3. Retrieval Quality → How do you make sure the right content gets found?
4. Continuous Learning → How does the system get smarter over time?
5. Agentic Behavior  → How does the chat go from knowing things to doing things?
```

---

## 1. Bootstrapping: Minimum Viable Knowledge

### Concepts to Understand

**The Cold Start Problem**
Every RAG system starts with the same question: how little data can you provide and still get useful responses? The answer depends on understanding what an LLM already knows vs. what it needs to be told.

An LLM like GPT-4o already knows:
- General business concepts, industry terminology, best practices
- How to hold a conversation, follow instructions, be helpful
- Common Q&A patterns for most industries

What it does NOT know:
- Anything specific to THIS business (pricing, policies, team, products)
- The owner's voice, opinions, and preferences
- Facts that changed after its training cutoff

**The "identity layer" concept**: The minimum viable knowledge base is NOT "everything about the business." It's the **identity layer** — the set of facts that make this business distinguishable from any other business in the same category. Without it, the LLM will give generic answers. With it, the LLM can blend its general knowledge with specific identity.

**Minimum viable data categories:**
| Category | Why it's essential | Example |
|---|---|---|
| Business identity | Without this, the LLM doesn't know who it is | Name, what you do, who you serve, where you're located |
| Differentiators | Without this, every business in the category sounds the same | What makes you different, your approach, your values |
| Core offerings | Without this, it can't answer the most common questions | Products/services, pricing structure, key features |
| Policies & boundaries | Without this, it will make up or assume policies | Hours, return policy, service area, what you don't do |
| Voice & tone | Without this, it sounds generic | Example Q&A pairs showing how the owner actually talks |

**Key insight**: 5 well-written paragraphs covering these categories will outperform 50 pages of unstructured dump. Quality and structure of content matters more than quantity at the bootstrap stage.

### What to Build: Hybrid Onboarding Flow

**Phase A — Structured wizard (captures the identity layer):**

Design a questionnaire that extracts the minimum viable knowledge. The key is asking questions that produce *differentiated* answers — not "What does your business do?" (generic) but "What would a customer be surprised to learn about how you work?" (identity-revealing).

Starter question set (aim for 8-12 questions):
1. What's your business name and what do you do in one sentence?
2. Who is your ideal customer? Describe them like a real person.
3. What are the top 3 things you want someone to know about your business?
4. What's the most common question people ask you? How do you usually answer?
5. What do you do differently from competitors?
6. What do you NOT do? (Boundaries are as important as capabilities)
7. What's your pricing model? (Even a rough range helps)
8. How should the chat sound — casual, professional, somewhere in between? Give an example sentence.

Each answer becomes a structured chunk in the knowledge base with proper metadata.

**Phase B — AI conversational interview (fills gaps and captures nuance):**

After the wizard, an AI reviews the structured answers and identifies gaps. Then it conducts a conversational interview:

```
"You mentioned you do custom furniture. I have a few follow-ups:
- What's the typical timeline from order to delivery?
- What materials do you work with?
- Is there a minimum order size?"
```

This is itself a RAG problem — the AI uses the wizard answers as context to generate smart follow-up questions. The interview transcript gets chunked and added to the knowledge base.

**Implementation approach:**
- Store wizard answers as structured markdown (one file per category)
- Use the LLM to generate follow-up questions based on gaps in the structured data
- Parse interview responses into additional chunks
- Run the indexing pipeline after both phases complete

---

## 2. Knowledge Design: Structuring Content for Retrieval

### Concepts to Understand

**Why structure matters more than volume**

Your current chunker splits by `##` headings. This works because each heading creates a semantically coherent unit. But the deeper principle is: **a chunk should be a self-contained answer to a plausible question.** If a chunk needs context from another chunk to make sense, the chunking is wrong.

**Chunk design principles:**
- **Self-contained**: Each chunk should make sense in isolation. Include enough context that the LLM can use it without needing other chunks.
- **Question-aligned**: Write content in a way that maps to how people actually ask questions. "Our return policy is 30 days for unused items" is better than burying it in a paragraph about shipping.
- **Metadata-rich**: Tags, categories, and types let you filter before searching. This is cheaper and more reliable than relying on semantic search alone.

**The "retrieval unit" concept:**

Think of each chunk not as "a piece of text" but as a **retrieval unit** — a package that contains everything the LLM needs to answer one type of question. Your personality.md file already does this well: each Q&A block is a retrieval unit for a specific question type.

**Content types and their chunking strategies:**

| Content Type | Best Chunking Strategy | Why |
|---|---|---|
| FAQs / Q&A pairs | One chunk per Q&A | Direct match to user questions |
| Policies (returns, shipping) | One chunk per policy | Self-contained, factual |
| Product/service descriptions | One chunk per product | People ask about specific things |
| About / story / philosophy | Paragraph-level chunks | Narrative content, multiple possible questions |
| Pricing | One chunk for overview + one per tier | Common question, needs to be findable |

**Overlap and redundancy:**

A common technique is to include a brief "context sentence" at the top of every chunk (e.g., "This is about [Business Name]'s return policy."). This helps embeddings and helps the LLM orient itself. Your chunker already prepends the title — this is good.

### What to Build

1. **Refactor your content structure** to be organized by retrieval unit rather than by document:
   ```
   content/
   ├── identity/
   │   ├── about.md           ← who, what, where
   │   ├── differentiators.md ← what makes you different
   │   └── voice.md           ← personality Q&A pairs
   ├── offerings/
   │   ├── service-1.md
   │   └── service-2.md
   ├── policies/
   │   ├── pricing.md
   │   ├── process.md
   │   └── boundaries.md      ← what you don't do
   └── projects/
       ├── project-1.md
       └── project-2.md
   ```

2. **Add a "context prefix" to your chunker** — prepend business identity to every chunk so the LLM always knows who it's speaking for, even if only one chunk is retrieved.

3. **Experiment with chunk overlap** — when splitting longer content, include 1-2 sentences from the previous chunk to maintain context. Measure whether retrieval quality improves.

---

## 3. Retrieval Quality: Making Sure the Right Content Gets Found

### Concepts to Understand

**Semantic search is not keyword search**

Your current pipeline embeds the user's question and finds the most similar chunks by vector distance. This works well when the question and the content use similar concepts, but fails in predictable ways:

- **Vocabulary mismatch**: User asks "how much does it cost?" but your content says "pricing starts at..." — semantic search usually handles this, but not always.
- **Ambiguous queries**: "Tell me about your process" could match design process, onboarding process, manufacturing process. Which chunks come back depends on embedding space proximity.
- **Negation blindness**: "What DON'T you do?" and "What do you do?" have very similar embeddings. Semantic search struggles with negation.

**Retrieval strategies (from simple to advanced):**

1. **Basic vector search** (what you have now)
   - Embed question → find top-K nearest chunks → inject into prompt
   - Good baseline, simple to implement

2. **Metadata-filtered search**
   - Use chunk metadata (type, tags) to narrow the search space before vector similarity
   - Example: if the question contains "price" or "cost", filter to `type: pricing` chunks first
   - Dramatically improves precision for known question categories

3. **Hybrid search (vector + keyword)**
   - Combine semantic similarity with BM25/keyword matching
   - Catches exact term matches that embedding similarity might miss
   - Pinecone supports this natively with sparse-dense vectors

4. **Query rewriting / HyDE**
   - Before searching, ask the LLM to rewrite the user's question as a hypothetical answer
   - "How much does it cost?" → "Our pricing starts at $X for the basic tier..."
   - The hypothetical answer often has better embedding similarity to actual content
   - This is called HyDE (Hypothetical Document Embeddings)

5. **Multi-query retrieval**
   - Generate 2-3 variations of the user's question, search for each, merge results
   - Catches different phrasings and angles
   - Simple to implement, noticeable quality improvement

**Re-ranking:**

After retrieving top-K chunks, use a second pass to re-order them by actual relevance. The simplest version: ask the LLM "which of these chunks is most relevant to this question?" and use the answer to reorder. More advanced: use a dedicated re-ranking model (Cohere Rerank, etc.).

**Retrieval evaluation — how to know if it's working:**

The most practical approach: look at your chat logs. For each question, check:
- Did the retrieved chunks contain the answer? (recall)
- Were the retrieved chunks relevant, or was there noise? (precision)
- Did the LLM use the chunks correctly? (generation quality)

You already log `retrieved_chunks` — this is your evaluation dataset.

### What to Build

1. **Add metadata filtering to your chat route** — detect question categories (pricing, process, about, etc.) and add a metadata filter to Pinecone queries. Start with simple keyword detection, graduate to LLM-based classification.

2. **Implement multi-query retrieval** — before searching, generate 2 query variations. Search for each, merge and deduplicate results. Compare quality against single-query.

3. **Build a retrieval quality dashboard** in your admin page — for each logged conversation, show the retrieved chunks alongside the question. Add a manual "relevant / not relevant" toggle so the owner can flag bad retrievals. This becomes your evaluation dataset.

4. **Experiment with HyDE** — add a step where the LLM generates a hypothetical answer before searching. Measure whether retrieval quality improves (it often does for ambiguous queries).

---

## 4. Continuous Learning: Getting Smarter Over Time

### Concepts to Understand

This is the most important section for your product vision. The three stages — manual, semi-automatic, fully automatic — each introduce new concepts.

### Stage 1: Manual Review (Owner Reviews Logs)

**What the owner looks at:**

The admin dashboard shows every conversation. The owner is looking for three types of signals:

| Signal | What it means | Action |
|---|---|---|
| "I don't know" responses | Knowledge gap — the system doesn't have this information | Owner writes new content and re-indexes |
| Wrong/misleading answers | Bad retrieval or bad content — right content wasn't found, or content is outdated | Owner fixes content, adjusts metadata, or rewrites for clarity |
| Correct but off-tone | Right info, wrong delivery — doesn't sound like the owner | Owner adds personality examples for this question type |

**The content flywheel:**
```
User asks question → System answers → Owner reviews →
  → If gap: write new content, re-index
  → If wrong: fix content, re-index
  → If off-tone: add personality example, re-index
→ System is now better for that question type
→ Next user asking similar question gets better answer
```

**Re-indexing strategies:**
- **Full re-index**: Delete all vectors, re-chunk everything, re-embed. Simple but slow. Good when content structure changes.
- **Incremental index**: Only re-embed changed/new files. Compare file hashes to detect changes. Much faster for content updates.
- **Real-time index**: When the owner saves new content, immediately embed and upsert. Best UX, requires a bit more infrastructure.

**What to build for Stage 1:**
- Enhance admin dashboard to group conversations by "gap detected" (low retrieval scores, "I don't know" responses)
- Add one-click "create content for this question" that pre-fills a markdown file template
- Build an incremental indexing script that detects changed files

### Stage 2: Semi-Automatic (System Suggests, Owner Approves)

**Automatic gap detection:**

Instead of the owner manually scanning every conversation, the system identifies patterns:

- **Clustering unanswered questions**: Group questions that got "I don't know" responses by topic. "5 people asked about shipping this week" is more actionable than individual logs.
- **Low-confidence scoring**: Track retrieval scores. If the top chunk has a similarity score below a threshold (e.g., 0.75), flag it as low-confidence.
- **Repeated questions**: If the same question keeps getting asked, the content for that topic should be prominent and polished.

**Suggested content generation:**

When a gap is detected, the system can draft new content:

```
System: "12 users asked about delivery times this week, but you don't 
have content covering this. Here's a draft based on how you've 
described your process in other content:

'Typical delivery takes 2-4 weeks depending on complexity. 
We'll give you a specific timeline after the initial consultation.'

Would you like to add this to your knowledge base?"
```

The LLM uses existing content as context to generate new content in the owner's voice. The owner reviews, edits if needed, and approves. Then the system re-indexes.

**Feedback signals beyond "approve/reject":**

- **Thumbs up/down from chat users**: End users can rate responses. Aggregate ratings surface quality issues.
- **Follow-up questions as signal**: If a user immediately follows up with a clarifying question, the first answer might have been incomplete.
- **Session length as signal**: Very short sessions (1 question) might mean the user got what they needed OR gave up. Very long sessions might mean the bot is struggling. Context matters.

**What to build for Stage 2:**
- Question clustering pipeline (group similar unanswered questions)
- Content suggestion generator (draft answers using existing content as style reference)
- Owner review queue: pending suggestions with approve/edit/reject actions
- User feedback mechanism (simple thumbs up/down on each response)

### Stage 3: Autonomous Improvement (Explore Carefully)

**Important caveat**: Fully autonomous learning is where things get risky. An AI that modifies its own knowledge base without oversight can introduce errors, drift from the owner's intent, or create feedback loops. Approach this with caution.

**Safe autonomous behaviors:**
- **Auto-indexing new content**: When the owner adds a new page to their website, automatically detect, chunk, and index it.
- **Freshness checks**: Periodically verify that indexed content still matches source documents. Flag or update stale content.
- **Synonym expansion**: Automatically create alternative phrasings for existing content to improve retrieval coverage.

**Risky autonomous behaviors (require safeguards):**
- **Auto-generating knowledge**: The system creates new content based on user interactions. Risk: hallucinated facts become part of the knowledge base.
- **Auto-editing existing content**: The system "improves" content based on feedback. Risk: meaning drift, loss of owner's voice.
- **Removing content**: The system decides something is outdated and removes it. Risk: losing important edge-case information.

**Safeguards for autonomous systems:**
- **Staging layer**: Autonomous changes go to a "draft" knowledge base that's tested against known questions before being promoted to production.
- **Confidence thresholds**: Only auto-approve changes where the system is highly confident.
- **Audit trail**: Every autonomous change is logged with the reasoning, so the owner can review and revert.
- **Canary testing**: Route a small percentage of queries through the updated knowledge base and compare quality against the current one.

**This is where fine-tuning enters the picture:**

Everything above uses RAG — you're changing what the model *sees*, not what it *knows*. Fine-tuning changes the model's weights using your data. The distinction:

| Approach | What changes | Best for | Downsides |
|---|---|---|---|
| RAG (content + retrieval) | What the model sees at query time | Factual knowledge, policies, specific info | Retrieval can fail, context window limits |
| Prompt engineering | How the model is instructed | Tone, format, guardrails, behavior rules | Limited by prompt length, no persistent learning |
| Fine-tuning | The model's weights | Consistent voice/style, domain jargon, response patterns | Expensive, slow to update, can degrade general ability |

**When fine-tuning makes sense:**
- You have hundreds of example conversations showing the "right" way to respond
- The style/voice needs to be consistent in ways that prompt engineering can't achieve
- You're paying for tokens and want to reduce prompt length (fine-tuned models need less instruction)

**When fine-tuning does NOT make sense (most cases):**
- Your factual knowledge changes frequently (fine-tuning is slow to update)
- You have fewer than ~100 high-quality examples
- RAG + good prompts already achieve the quality you need

For your use case, RAG + prompt engineering will take you very far before fine-tuning becomes necessary. Focus there first.

---

## 5. Agentic Behavior: From Knowing to Doing

### Concepts to Understand

**What makes something "agentic"?**

A standard RAG chatbot is reactive: user asks, system retrieves, LLM answers. An agentic system adds a planning and action layer:

```
Standard RAG:    Question → Retrieve → Answer
Agentic:         Question → Plan → [Retrieve | Use Tool | Ask Clarification] → Act → Verify → Answer
```

The key differences:
- **Tool use**: The LLM can call external functions (check calendar, send email, query a database)
- **Multi-step reasoning**: The LLM breaks a complex request into steps and executes them in sequence
- **Decision-making**: The LLM decides WHICH tool to use and WHEN, rather than always following the same pipeline
- **State management**: The agent maintains context across multiple steps, remembering what it's already done

**The tool-use pattern:**

Instead of just returning text, you give the LLM a set of "tools" it can call:

```typescript
const tools = {
  checkAvailability: {
    description: "Check if a date/time is available for booking",
    parameters: { date: "string", service: "string" },
    execute: async ({ date, service }) => {
      // Actually check the calendar
      return { available: true, nextSlot: "2pm" };
    }
  },
  sendEmail: {
    description: "Send an email to the business owner",
    parameters: { subject: "string", body: "string" },
    execute: async ({ subject, body }) => {
      // Actually send the email
    }
  }
};
```

The LLM sees tool descriptions and decides when to use them. If a user asks "Can I book a consultation next Tuesday?", the LLM calls `checkAvailability`, gets the result, and responds with the actual answer.

**Progression from Q&A to agentic:**

| Level | Capability | Example |
|---|---|---|
| 0 - Static Q&A | Answer from knowledge base | "What are your hours?" → "We're open 9-5" |
| 1 - Dynamic lookup | Query external data at runtime | "Are you open right now?" → checks current time + hours → "Yes, we close in 2 hours" |
| 2 - Single action | Perform one action | "Book me for Tuesday at 2pm" → creates calendar event |
| 3 - Multi-step | Chain multiple actions | "Book me in and send a confirmation" → creates event + sends email |
| 4 - Autonomous | Plan and execute complex workflows | "Handle this customer complaint" → reads history, drafts response, escalates if needed |

**Start at Level 1.** It's the smallest useful step and teaches the core pattern.

**Guardrails for agentic systems:**

Since you said "flexible + honest" for your guardrail preference, the key principles:
- **Transparency**: Always tell the user what action you're about to take before doing it
- **Confirmation for destructive actions**: "I'll send this email — does this look right?"
- **Scope limits**: Define what the agent CAN and CANNOT do. Start narrow, expand with confidence.
- **Fallback to human**: When uncertain, hand off to the business owner rather than guessing

### What to Build (Progressive)

**Level 1 — Dynamic lookup tools:**
- Business hours checker (is the business open right now?)
- FAQ search with structured responses
- Link to relevant pages/products based on the question

**Level 2 — Single actions (with confirmation):**
- Contact form submission (collect info, ask for confirmation, submit)
- Appointment scheduling (check availability, propose time, book with confirmation)
- Email notification to business owner ("Someone asked about X, here's the conversation")

**Level 3 — Multi-step workflows:**
- Full booking flow: check availability → propose options → confirm → book → send confirmation
- Lead qualification: ask qualifying questions → score the lead → route appropriately

---

## Implementation Roadmap

Based on your current project state, here's the suggested build order. Each step teaches new concepts through implementation.

### Phase 1: Bootstrap Better (1-2 weeks of learning)
**Concepts**: Cold start, identity layer, minimum viable knowledge
- [ ] Design the 8-12 question onboarding wizard
- [ ] Build the wizard UI that generates structured markdown
- [ ] Build the AI follow-up interview that fills gaps
- [ ] Test: can 10 minutes of owner input produce a useful chatbot?

### Phase 2: Improve Retrieval (1 week)
**Concepts**: Hybrid search, query rewriting, re-ranking
- [ ] Add metadata filtering to your Pinecone queries
- [ ] Implement multi-query retrieval (2 query variations)
- [ ] Experiment with HyDE (hypothetical document embeddings)
- [ ] Build retrieval quality tracking in admin dashboard

### Phase 3: Manual Feedback Loop (1 week)
**Concepts**: Content flywheel, gap detection, incremental indexing
- [ ] Enhance admin dashboard: group by gaps, low-confidence, repeated questions
- [ ] One-click "create content for this gap" workflow
- [ ] Build incremental re-indexing (detect changed files, update only those)

### Phase 4: Semi-Automatic Learning (1-2 weeks)
**Concepts**: Clustering, content generation, feedback signals
- [ ] Build question clustering (group similar unanswered questions)
- [ ] Content suggestion generator (draft answers in owner's voice)
- [ ] Owner review queue: approve/edit/reject suggestions
- [ ] Add user-facing thumbs up/down feedback

### Phase 5: First Agentic Features (1-2 weeks)
**Concepts**: Tool use, function calling, confirmation patterns
- [ ] Add one dynamic lookup tool (e.g., hours/availability check)
- [ ] Implement the tool-use pattern in your chat route
- [ ] Add confirmation step for any action-taking tools
- [ ] Build a second tool and observe multi-tool behavior

### Phase 6: Autonomous Improvement (Ongoing)
**Concepts**: Auto-indexing, freshness, staging, canary testing
- [ ] Auto-detect new/changed content and re-index
- [ ] Build a staging layer for testing knowledge base changes
- [ ] Implement confidence-based auto-approval for low-risk changes

---

## Key Metrics to Track

As you build, these metrics tell you if you're improving:

| Metric | How to measure | Target |
|---|---|---|
| Answer rate | % of questions that get a substantive answer (not "I don't know") | > 85% |
| Retrieval precision | % of retrieved chunks that were actually relevant | > 70% |
| User satisfaction | Thumbs up ratio | > 80% |
| Session depth | Average messages per conversation | 2-4 (sweet spot) |
| Gap closure rate | How fast new question types get covered | < 48 hours |
| Bootstrap time | Time from "new business" to "useful chatbot" | < 15 minutes |

---

## Resources & Further Reading

- **RAG fundamentals**: Search "retrieval augmented generation" in the Vercel AI SDK docs and LangChain docs for implementation patterns
- **Chunking strategies**: Research "semantic chunking" and "parent-child chunking" for advanced approaches
- **HyDE paper**: "Precise Zero-Shot Dense Retrieval without Relevance Labels" — the original hypothetical document embedding idea
- **Tool use / function calling**: Vercel AI SDK's `tools` parameter in `streamText` — this is how you add agentic capabilities to your existing code
- **Evaluation**: RAGAS framework for automated RAG evaluation metrics
- **Fine-tuning (when ready)**: OpenAI's fine-tuning guide, but only after RAG + prompts hit their ceiling
