# Knowledge Base Bootstrapper — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a standalone local Next.js app that interviews a business owner through a wizard + AI chat, then generates `content/*.md` files for an existing RAG pipeline.

**Architecture:** Three-page app (wizard → interview → generate) with localStorage for state between pages. Two API routes: one for the AI interviewer chat, one for markdown generation + file writing. Same Vercel AI SDK stack as the portfolio project.

**Tech Stack:** Next.js 16 (App Router), React 19, Tailwind CSS 4, Vercel AI SDK + AI Gateway (openai/gpt-4o-mini), Vitest for tests.

**Spec:** `docs/superpowers/specs/2026-04-06-knowledge-bootstrapper-design.md`

**IMPORTANT:** Before writing any Next.js code, read the relevant guide in `node_modules/next/dist/docs/` per the project's AGENTS.md. This version of Next.js may have breaking changes from training data.

---

## File Structure

```
knowledge-bootstrapper/         ← new project, sibling to simplechatportfolio
├── app/
│   ├── layout.tsx              ← root layout, minimal chrome
│   ├── globals.css             ← styles (dark/light, same vars as portfolio)
│   ├── page.tsx                ← wizard: 8-step form
│   ├── interview/
│   │   └── page.tsx            ← AI chat interview
│   ├── generate/
│   │   └── page.tsx            ← preview + save generated files
│   └── api/
│       ├── interview/
│       │   └── route.ts        ← streaming chat for AI interviewer
│       └── generate/
│           └── route.ts        ← markdown generation + file writing
├── lib/
│   ├── types.ts                ← WizardData, InterviewData, GeneratedFile
│   ├── questions.ts            ← wizard question definitions (data-driven)
│   ├── prompts.ts              ← system prompts for interview + generation
│   └── storage.ts              ← localStorage helpers (get/set/clear)
├── components/
│   ├── wizard-step.tsx         ← single wizard step (question + input)
│   ├── progress-bar.tsx        ← wizard progress indicator
│   ├── chat.tsx                ← interview chat UI (messages + input)
│   └── file-preview.tsx        ← tabbed markdown file preview
├── vitest.config.ts
├── package.json
├── tsconfig.json
├── next.config.ts
├── .env.local                  ← AI_GATEWAY_API_KEY
└── output/content/             ← default output directory
```

---

### Task 1: Scaffold Project

**Files:**
- Create: `knowledge-bootstrapper/package.json`
- Create: `knowledge-bootstrapper/tsconfig.json`
- Create: `knowledge-bootstrapper/next.config.ts`
- Create: `knowledge-bootstrapper/app/layout.tsx`
- Create: `knowledge-bootstrapper/app/globals.css`
- Create: `knowledge-bootstrapper/app/page.tsx`
- Create: `knowledge-bootstrapper/.env.local`

- [ ] **Step 1: Create the project with create-next-app**

```bash
cd /Users/treyfour/dev
npx create-next-app@latest knowledge-bootstrapper --typescript --tailwind --eslint --app --src-dir=false --import-alias="@/*" --turbopack
```

Select defaults when prompted. This gives us Next.js 16 + Tailwind 4 + App Router.

- [ ] **Step 2: Install dependencies**

```bash
cd /Users/treyfour/dev/knowledge-bootstrapper
npm install ai @ai-sdk/gateway
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/dom
```

- [ ] **Step 3: Add AI Gateway env var**

Create `.env.local`:
```
AI_GATEWAY_API_KEY=your-key-here
```

Copy the actual key from `../simplechatportfolio/.env.local` if available.

- [ ] **Step 4: Set up globals.css with the same design tokens as portfolio**

Replace the generated `app/globals.css` with:

```css
@import "tailwindcss";

:root {
  --background: #ffffff;
  --foreground: #111111;
  --secondary: #666666;
  --tertiary: #999999;
  --border: #e5e5e5;
  --surface: #fafafa;
  --accent: #2563eb;
}

@theme inline {
  --color-background: var(--background);
  --color-foreground: var(--foreground);
  --color-secondary: var(--secondary);
  --color-tertiary: var(--tertiary);
  --color-border: var(--border);
  --color-surface: var(--surface);
  --color-accent: var(--accent);
  --font-sans: var(--font-geist-sans);
  --font-mono: var(--font-geist-mono);
}

@media (prefers-color-scheme: dark) {
  :root {
    --background: #000000;
    --foreground: #ededed;
    --secondary: #a0a0a0;
    --tertiary: #666666;
    --border: #222222;
    --surface: #111111;
    --accent: #3b82f6;
  }
}

body {
  background: var(--background);
  color: var(--foreground);
  font-family: var(--font-sans), system-ui, sans-serif;
}
```

- [ ] **Step 5: Set up root layout**

Replace `app/layout.tsx`:

```tsx
import type { Metadata } from "next";
import { Geist } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Knowledge Base Bootstrapper",
  description: "Generate a knowledge base for your RAG-powered chat",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${geistSans.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col bg-background text-foreground">
        <header className="border-b border-border px-6 py-4">
          <div className="max-w-xl mx-auto">
            <h1 className="text-sm font-medium text-foreground">
              Knowledge Base Bootstrapper
            </h1>
          </div>
        </header>
        <main className="flex-1">{children}</main>
      </body>
    </html>
  );
}
```

- [ ] **Step 6: Add a placeholder home page and verify it runs**

Replace `app/page.tsx`:

```tsx
export default function Home() {
  return (
    <div className="max-w-xl mx-auto px-6 py-16">
      <h2 className="text-2xl font-semibold">Welcome</h2>
      <p className="mt-2 text-secondary">Wizard will go here.</p>
    </div>
  );
}
```

Run: `npm run dev`
Expected: App loads at localhost:3000 with "Welcome" heading.

- [ ] **Step 7: Set up vitest config**

Create `vitest.config.ts`:

```ts
import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "."),
    },
  },
});
```

Add to `package.json` scripts:
```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 8: Commit**

```bash
git init
git add -A
git commit -m "feat: scaffold knowledge-bootstrapper project

Next.js 16 + Tailwind 4 + Vercel AI SDK + Vitest setup.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 2: Types and Storage Helpers

**Files:**
- Create: `lib/types.ts`
- Create: `lib/storage.ts`
- Create: `lib/__tests__/storage.test.ts`

- [ ] **Step 1: Write failing test for storage helpers**

Create `lib/__tests__/storage.test.ts`:

```ts
import { describe, it, expect, beforeEach } from "vitest";
import { getWizardData, setWizardData, getInterviewData, setInterviewData, clearAll } from "../storage";

beforeEach(() => {
  localStorage.clear();
});

describe("storage", () => {
  it("returns null when no wizard data stored", () => {
    expect(getWizardData()).toBeNull();
  });

  it("round-trips wizard data", () => {
    const data = {
      businessName: "Test Co",
      whatYouDo: "We test things",
      idealCustomer: "Developers",
      topThreeThings: ["Fast", "Reliable", "Cheap"],
      commonQuestion: "How much?",
      commonAnswer: "It depends",
      differentiator: "We're the best",
      boundaries: "We don't do X",
      voiceStyle: "casual" as const,
      voiceExample: "Hey, what's up?",
    };
    setWizardData(data);
    expect(getWizardData()).toEqual(data);
  });

  it("round-trips interview data", () => {
    const data = {
      messages: [
        { role: "assistant" as const, content: "Tell me more" },
        { role: "user" as const, content: "We sell widgets" },
      ],
      completedAt: "2026-04-06T12:00:00Z",
    };
    setInterviewData(data);
    expect(getInterviewData()).toEqual(data);
  });

  it("clearAll removes both keys", () => {
    setWizardData({ businessName: "Test" } as any);
    setInterviewData({ messages: [], completedAt: "" });
    clearAll();
    expect(getWizardData()).toBeNull();
    expect(getInterviewData()).toBeNull();
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/__tests__/storage.test.ts`
Expected: FAIL — modules not found.

- [ ] **Step 3: Create types**

Create `lib/types.ts`:

```ts
export interface WizardData {
  businessName: string;
  whatYouDo: string;
  idealCustomer: string;
  topThreeThings: [string, string, string];
  commonQuestion: string;
  commonAnswer: string;
  differentiator: string;
  boundaries: string;
  voiceStyle: "casual" | "professional" | "friendly-expert";
  voiceExample: string;
}

export interface InterviewMessage {
  role: "assistant" | "user";
  content: string;
}

export interface InterviewData {
  messages: InterviewMessage[];
  completedAt: string;
}

export interface GeneratedFile {
  filename: string;
  content: string;
}
```

- [ ] **Step 4: Create storage helpers**

Create `lib/storage.ts`:

```ts
import type { WizardData, InterviewData } from "./types";

const WIZARD_KEY = "wizardData";
const INTERVIEW_KEY = "interviewData";

export function getWizardData(): WizardData | null {
  const raw = localStorage.getItem(WIZARD_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setWizardData(data: WizardData): void {
  localStorage.setItem(WIZARD_KEY, JSON.stringify(data));
}

export function getInterviewData(): InterviewData | null {
  const raw = localStorage.getItem(INTERVIEW_KEY);
  return raw ? JSON.parse(raw) : null;
}

export function setInterviewData(data: InterviewData): void {
  localStorage.setItem(INTERVIEW_KEY, JSON.stringify(data));
}

export function clearAll(): void {
  localStorage.removeItem(WIZARD_KEY);
  localStorage.removeItem(INTERVIEW_KEY);
}
```

- [ ] **Step 5: Run tests to verify they pass**

Run: `npx vitest run lib/__tests__/storage.test.ts`
Expected: All 4 tests PASS.

- [ ] **Step 6: Commit**

```bash
git add lib/types.ts lib/storage.ts lib/__tests__/storage.test.ts
git commit -m "feat: add shared types and localStorage helpers

WizardData, InterviewData, GeneratedFile types.
Storage helpers with get/set/clear for wizard and interview data.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 3: Wizard Question Definitions

**Files:**
- Create: `lib/questions.ts`
- Create: `lib/__tests__/questions.test.ts`

- [ ] **Step 1: Write failing test**

Create `lib/__tests__/questions.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { WIZARD_QUESTIONS } from "../questions";

describe("WIZARD_QUESTIONS", () => {
  it("has 8 questions", () => {
    expect(WIZARD_QUESTIONS).toHaveLength(8);
  });

  it("each question has required fields", () => {
    for (const q of WIZARD_QUESTIONS) {
      expect(q.id).toBeTruthy();
      expect(q.prompt).toBeTruthy();
      expect(q.field).toBeTruthy();
      expect(["text", "textarea", "triple-textarea", "qa-pair", "voice"]).toContain(q.type);
    }
  });

  it("maps to WizardData fields", () => {
    const fields = WIZARD_QUESTIONS.map((q) => q.field);
    expect(fields).toContain("businessName");
    expect(fields).toContain("whatYouDo");
    expect(fields).toContain("voiceStyle");
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `npx vitest run lib/__tests__/questions.test.ts`
Expected: FAIL — module not found.

- [ ] **Step 3: Create question definitions**

Create `lib/questions.ts`:

```ts
export interface WizardQuestion {
  id: string;
  step: number;
  prompt: string;
  description?: string;
  field: string;
  type: "text" | "textarea" | "triple-textarea" | "qa-pair" | "voice";
}

export const WIZARD_QUESTIONS: WizardQuestion[] = [
  {
    id: "business-name",
    step: 1,
    prompt: "What's your business name?",
    field: "businessName",
    type: "text",
  },
  {
    id: "what-you-do",
    step: 2,
    prompt: "Describe your business in one sentence, as you'd tell a friend.",
    description: "Don't overthink it — just say what you do.",
    field: "whatYouDo",
    type: "textarea",
  },
  {
    id: "ideal-customer",
    step: 3,
    prompt: "Describe your ideal customer like a real person.",
    description: "Who are they? What do they need? What frustrates them?",
    field: "idealCustomer",
    type: "textarea",
  },
  {
    id: "top-three",
    step: 4,
    prompt: "What are the 3 most important things someone should know about your business?",
    field: "topThreeThings",
    type: "triple-textarea",
  },
  {
    id: "common-qa",
    step: 5,
    prompt: "What's the question people ask you most? How do you usually answer it?",
    description: "Give a real answer, in your own words.",
    field: "commonQA",
    type: "qa-pair",
  },
  {
    id: "differentiator",
    step: 6,
    prompt: "What do you do differently from others in your space?",
    description: "What would a customer be surprised to learn about how you work?",
    field: "differentiator",
    type: "textarea",
  },
  {
    id: "boundaries",
    step: 7,
    prompt: "What's something people assume you do that you actually don't?",
    description: "Boundaries help the chat avoid making promises you can't keep.",
    field: "boundaries",
    type: "textarea",
  },
  {
    id: "voice",
    step: 8,
    prompt: "How should your chat sound?",
    description: "Pick a style, then write an example sentence the way you'd actually say it.",
    field: "voiceStyle",
    type: "voice",
  },
];
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run lib/__tests__/questions.test.ts`
Expected: All 3 tests PASS.

- [ ] **Step 5: Commit**

```bash
git add lib/questions.ts lib/__tests__/questions.test.ts
git commit -m "feat: add wizard question definitions

8 data-driven questions covering identity layer categories.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 4: Wizard UI

**Files:**
- Create: `components/progress-bar.tsx`
- Create: `components/wizard-step.tsx`
- Modify: `app/page.tsx`

- [ ] **Step 1: Create ProgressBar component**

Create `components/progress-bar.tsx`:

```tsx
export function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = ((current + 1) / total) * 100;
  return (
    <div className="w-full">
      <div className="flex justify-between text-xs text-tertiary mb-2">
        <span>Step {current + 1} of {total}</span>
      </div>
      <div className="h-1 bg-border rounded-full overflow-hidden">
        <div
          className="h-full bg-accent rounded-full transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create WizardStep component**

Create `components/wizard-step.tsx`:

```tsx
import type { WizardQuestion } from "@/lib/questions";

interface WizardStepProps {
  question: WizardQuestion;
  value: any;
  onChange: (field: string, value: any) => void;
}

export function WizardStep({ question, value, onChange }: WizardStepProps) {
  const inputClass =
    "w-full bg-surface border border-border rounded-xl px-4 py-3 text-sm text-foreground placeholder:text-tertiary focus:outline-none focus:border-accent transition-colors resize-none";

  return (
    <div>
      <h2 className="text-xl font-semibold text-foreground">{question.prompt}</h2>
      {question.description && (
        <p className="mt-2 text-sm text-secondary">{question.description}</p>
      )}

      <div className="mt-6">
        {question.type === "text" && (
          <input
            type="text"
            className={inputClass}
            value={value || ""}
            onChange={(e) => onChange(question.field, e.target.value)}
            autoFocus
          />
        )}

        {question.type === "textarea" && (
          <textarea
            className={inputClass}
            rows={4}
            value={value || ""}
            onChange={(e) => onChange(question.field, e.target.value)}
            autoFocus
          />
        )}

        {question.type === "triple-textarea" && (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((i) => (
              <textarea
                key={i}
                className={inputClass}
                rows={2}
                placeholder={`Thing ${i + 1}`}
                value={(value as string[])?.[i] || ""}
                onChange={(e) => {
                  const arr = [...((value as string[]) || ["", "", ""])];
                  arr[i] = e.target.value;
                  onChange(question.field, arr);
                }}
                autoFocus={i === 0}
              />
            ))}
          </div>
        )}

        {question.type === "qa-pair" && (
          <div className="flex flex-col gap-3">
            <div>
              <label className="text-xs text-tertiary uppercase tracking-wide">
                The question they ask
              </label>
              <textarea
                className={`${inputClass} mt-1`}
                rows={2}
                value={value?.question || ""}
                onChange={(e) =>
                  onChange("commonQuestion", e.target.value)
                }
                autoFocus
              />
            </div>
            <div>
              <label className="text-xs text-tertiary uppercase tracking-wide">
                How you usually answer
              </label>
              <textarea
                className={`${inputClass} mt-1`}
                rows={3}
                value={value?.answer || ""}
                onChange={(e) =>
                  onChange("commonAnswer", e.target.value)
                }
              />
            </div>
          </div>
        )}

        {question.type === "voice" && (
          <div className="flex flex-col gap-4">
            <div className="flex gap-2">
              {(["casual", "professional", "friendly-expert"] as const).map(
                (style) => (
                  <button
                    key={style}
                    type="button"
                    onClick={() => onChange("voiceStyle", style)}
                    className={`px-4 py-2 rounded-full border text-sm transition-colors ${
                      value?.style === style
                        ? "border-accent bg-accent/10 text-accent"
                        : "border-border text-secondary hover:text-foreground"
                    }`}
                  >
                    {style}
                  </button>
                )
              )}
            </div>
            <div>
              <label className="text-xs text-tertiary uppercase tracking-wide">
                Example sentence in your voice
              </label>
              <textarea
                className={`${inputClass} mt-1`}
                rows={2}
                placeholder="Write something the way you'd actually say it..."
                value={value?.example || ""}
                onChange={(e) =>
                  onChange("voiceExample", e.target.value)
                }
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Build the wizard page**

Replace `app/page.tsx`:

```tsx
"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { WIZARD_QUESTIONS } from "@/lib/questions";
import { WizardStep } from "@/components/wizard-step";
import { ProgressBar } from "@/components/progress-bar";
import { setWizardData } from "@/lib/storage";
import type { WizardData } from "@/lib/types";

export default function WizardPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [data, setData] = useState<Record<string, any>>({});

  const question = WIZARD_QUESTIONS[step];
  const isLast = step === WIZARD_QUESTIONS.length - 1;

  function getValue() {
    if (question.type === "qa-pair") {
      return { question: data.commonQuestion || "", answer: data.commonAnswer || "" };
    }
    if (question.type === "voice") {
      return { style: data.voiceStyle || "", example: data.voiceExample || "" };
    }
    return data[question.field];
  }

  function isStepValid(): boolean {
    if (question.type === "triple-textarea") {
      const arr = data[question.field] as string[] | undefined;
      return !!arr && arr.filter(Boolean).length === 3;
    }
    if (question.type === "qa-pair") {
      return !!data.commonQuestion?.trim() && !!data.commonAnswer?.trim();
    }
    if (question.type === "voice") {
      return !!data.voiceStyle && !!data.voiceExample?.trim();
    }
    return !!data[question.field]?.trim?.();
  }

  function handleChange(field: string, value: any) {
    setData((prev) => ({ ...prev, [field]: value }));
  }

  function handleNext() {
    if (isLast) {
      const wizardData: WizardData = {
        businessName: data.businessName || "",
        whatYouDo: data.whatYouDo || "",
        idealCustomer: data.idealCustomer || "",
        topThreeThings: (data.topThreeThings || ["", "", ""]) as [string, string, string],
        commonQuestion: data.commonQuestion || "",
        commonAnswer: data.commonAnswer || "",
        differentiator: data.differentiator || "",
        boundaries: data.boundaries || "",
        voiceStyle: data.voiceStyle || "casual",
        voiceExample: data.voiceExample || "",
      };
      setWizardData(wizardData);
      router.push("/interview");
    } else {
      setStep((s) => s + 1);
    }
  }

  return (
    <div className="max-w-xl mx-auto px-6 py-12">
      <ProgressBar current={step} total={WIZARD_QUESTIONS.length} />

      <div className="mt-10">
        <WizardStep
          key={question.id}
          question={question}
          value={getValue()}
          onChange={handleChange}
        />
      </div>

      <div className="mt-8 flex justify-between">
        <button
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 0}
          className="text-sm text-secondary hover:text-foreground disabled:opacity-30 transition-colors"
        >
          Back
        </button>
        <button
          onClick={handleNext}
          disabled={!isStepValid()}
          className="px-6 py-2 rounded-full bg-foreground text-background text-sm font-medium
            hover:opacity-80 disabled:opacity-30 transition-opacity"
        >
          {isLast ? "Start Interview" : "Next"}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 4: Verify wizard renders and navigates**

Run: `npm run dev`
Manually test: navigate through all 8 steps, fill in values, click Next/Back. Verify "Start Interview" on last step attempts to navigate to `/interview`.

- [ ] **Step 5: Commit**

```bash
git add components/progress-bar.tsx components/wizard-step.tsx app/page.tsx
git commit -m "feat: build 8-step wizard UI

Step-by-step form with progress bar, back/next navigation,
and validation. Stores WizardData to localStorage on completion.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 5: Interview API Route

**Files:**
- Create: `lib/prompts.ts`
- Create: `app/api/interview/route.ts`

- [ ] **Step 1: Create the system prompts file**

Create `lib/prompts.ts`:

```ts
import type { WizardData } from "./types";

export function buildInterviewSystemPrompt(wizard: WizardData): string {
  const wizardSummary = `
Business name: ${wizard.businessName}
What they do: ${wizard.whatYouDo}
Ideal customer: ${wizard.idealCustomer}
Top 3 things to know:
  1. ${wizard.topThreeThings[0]}
  2. ${wizard.topThreeThings[1]}
  3. ${wizard.topThreeThings[2]}
Most common Q: ${wizard.commonQuestion}
Their answer: ${wizard.commonAnswer}
Differentiator: ${wizard.differentiator}
Boundaries (what they don't do): ${wizard.boundaries}
Voice style: ${wizard.voiceStyle}
Voice example: "${wizard.voiceExample}"
`.trim();

  return `You are an expert knowledge base interviewer helping a business owner capture everything their AI chat assistant needs to know.

You have their initial answers from an onboarding wizard:

${wizardSummary}

Your job:
1. Start by briefly acknowledging what you know (2-3 sentences, not a full recap)
2. Ask ONE follow-up question at a time about areas not yet covered
3. Focus on: specific products/services, pricing, process/timeline, policies, hours, location details, and anything a customer would commonly ask
4. Match the owner's energy — if their wizard answers were casual, be casual
5. After each answer, internally assess which categories still have gaps
6. When all categories have at least one substantive data point, offer to wrap up: "I think I have a solid picture of your business. Ready to generate your knowledge base, or is there anything else you'd like to add?"

Categories to track: identity, audience, offerings, policies, differentiators, boundaries, voice

Do NOT:
- Ask about things already well-covered by the wizard
- Ask more than one question at a time
- Be overly formal or corporate
- Continue past 15 exchanges`;
}

export function buildGenerationPrompt(wizard: WizardData, transcript: string): string {
  return `You are a technical content generator. Given a business owner's onboarding wizard answers and interview transcript, generate markdown files for a RAG-powered chat system.

Wizard data:
Business name: ${wizard.businessName}
What they do: ${wizard.whatYouDo}
Ideal customer: ${wizard.idealCustomer}
Top 3 things to know:
  1. ${wizard.topThreeThings[0]}
  2. ${wizard.topThreeThings[1]}
  3. ${wizard.topThreeThings[2]}
Most common Q: ${wizard.commonQuestion}
Their answer: ${wizard.commonAnswer}
Differentiator: ${wizard.differentiator}
Boundaries: ${wizard.boundaries}
Voice style: ${wizard.voiceStyle}
Voice example: "${wizard.voiceExample}"

Interview transcript:
${transcript}

Generate the following files. Each file must have YAML frontmatter with type, title, and tags fields. Each ## section should be a self-contained answer to one type of question a customer might ask.

Rules:
- Use the owner's exact words and phrasing when possible — don't paraphrase into corporate speak
- Start each file with a brief line that includes the business name (context prefix for retrieval)
- For personality.md, convert interview exchanges into Q&A pairs that demonstrate the owner's voice
- Each ## section = one retrieval unit = one plausible customer question
- If information is thin for a category, write what you have — don't pad

Files to generate:
1. about.md (type: bio) — who they are, what they do, background
2. offerings.md (type: offerings) — products, services, what they provide
3. policies.md (type: policies) — pricing, hours, timelines, boundaries
4. differentiators.md (type: differentiator) — what makes them different
5. personality.md (type: personality) — Q&A pairs showing voice and tone
6. skills.md (type: skill) — tools, methods, expertise (if discussed)

Return as JSON with this exact shape: { "files": [{ "filename": "about.md", "content": "---\\ntype: bio\\n..." }, ...] }
Return ONLY the JSON. No markdown fences, no explanation.`;
}
```

- [ ] **Step 2: Create the interview API route**

Create `app/api/interview/route.ts`:

```ts
import { streamText } from "ai";
import { gateway } from "@ai-sdk/gateway";
import { buildInterviewSystemPrompt } from "@/lib/prompts";
import type { WizardData } from "@/lib/types";

export async function POST(request: Request) {
  const { messages, wizardData } = (await request.json()) as {
    messages: { role: "user" | "assistant"; content: string }[];
    wizardData: WizardData;
  };

  const systemPrompt = buildInterviewSystemPrompt(wizardData);

  const result = streamText({
    model: gateway("openai/gpt-4o-mini"),
    system: systemPrompt,
    messages,
  });

  return result.toTextStreamResponse();
}
```

- [ ] **Step 3: Verify the route compiles**

Run: `npm run dev`
Expected: No compilation errors. Route is available at `/api/interview`.

- [ ] **Step 4: Commit**

```bash
git add lib/prompts.ts app/api/interview/route.ts
git commit -m "feat: add interview API route and system prompts

Streaming chat endpoint that receives wizard context and conducts
a multi-turn knowledge base interview.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 6: Interview Chat UI

**Files:**
- Create: `components/chat.tsx`
- Create: `app/interview/page.tsx`

- [ ] **Step 1: Create the Chat component**

Create `components/chat.tsx`:

```tsx
"use client";

import { useState, useRef, useEffect } from "react";

interface Message {
  id: string;
  role: "user" | "assistant";
  content: string;
}

interface ChatProps {
  onMessage?: (messages: Message[]) => void;
  endpoint: string;
  extraBody?: Record<string, any>;
  initialAssistantMessage?: boolean;
}

export function Chat({ onMessage, endpoint, extraBody, initialAssistantMessage }: ChatProps) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const didInit = useRef(false);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
  }, [messages]);

  // Auto-resize textarea
  useEffect(() => {
    const ta = textareaRef.current;
    if (ta) {
      ta.style.height = "auto";
      ta.style.height = ta.scrollHeight + "px";
    }
  }, [input]);

  // Send initial empty request to get first AI message
  useEffect(() => {
    if (initialAssistantMessage && !didInit.current) {
      didInit.current = true;
      sendMessages([]);
    }
  }, [initialAssistantMessage]);

  async function sendMessages(currentMessages: Message[]) {
    setIsLoading(true);
    const assistantId = crypto.randomUUID();
    const placeholder: Message = { id: assistantId, role: "assistant", content: "" };
    const withPlaceholder = [...currentMessages, placeholder];
    setMessages(withPlaceholder);

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: currentMessages.map((m) => ({ role: m.role, content: m.content })),
          ...extraBody,
        }),
      });

      if (!res.ok || !res.body) throw new Error("Request failed");

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let accumulated = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        accumulated += decoder.decode(value, { stream: true });
        setMessages((prev) =>
          prev.map((m) => (m.id === assistantId ? { ...m, content: accumulated } : m))
        );
      }

      const final = withPlaceholder.map((m) =>
        m.id === assistantId ? { ...m, content: accumulated } : m
      );
      setMessages(final);
      onMessage?.(final);
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === assistantId ? { ...m, content: "Something went wrong. Try again." } : m
        )
      );
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSubmit(e?: React.FormEvent) {
    e?.preventDefault();
    const text = input.trim();
    if (!text || isLoading) return;

    const userMsg: Message = { id: crypto.randomUUID(), role: "user", content: text };
    const updated = [...messages, userMsg];
    setMessages(updated);
    setInput("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";
    await sendMessages(updated);
  }

  return (
    <div className="flex flex-col h-full">
      <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] text-sm leading-relaxed whitespace-pre-wrap ${
                msg.role === "user"
                  ? "rounded-2xl bg-foreground text-background px-4 py-2.5"
                  : "text-foreground/90"
              }`}
            >
              {msg.content || (isLoading ? "..." : "")}
            </div>
          </div>
        ))}
      </div>

      <form onSubmit={handleSubmit} className="p-3 pt-2">
        <div className="relative rounded-2xl border border-border bg-background shadow-sm focus-within:border-foreground/30">
          <textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit();
              }
            }}
            placeholder="Type your answer..."
            rows={1}
            disabled={isLoading}
            className="w-full bg-transparent px-4 pr-12 text-sm text-foreground placeholder:text-tertiary resize-none focus:outline-none min-h-[48px] max-h-32 leading-[48px]"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-xl bg-foreground text-background p-1.5 hover:opacity-80 disabled:opacity-30 transition-opacity"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 19V5M5 12l7-7 7 7" />
            </svg>
          </button>
        </div>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Create the interview page**

Create `app/interview/page.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Chat } from "@/components/chat";
import { getWizardData, setInterviewData } from "@/lib/storage";
import type { WizardData, InterviewMessage } from "@/lib/types";

export default function InterviewPage() {
  const router = useRouter();
  const [wizardData, setWizardDataState] = useState<WizardData | null>(null);
  const [messageCount, setMessageCount] = useState(0);
  const [latestMessages, setLatestMessages] = useState<InterviewMessage[]>([]);

  useEffect(() => {
    const data = getWizardData();
    if (!data) {
      router.push("/");
      return;
    }
    setWizardDataState(data);
  }, [router]);

  function handleMessageUpdate(messages: { id: string; role: "user" | "assistant"; content: string }[]) {
    const cleaned: InterviewMessage[] = messages.map((m) => ({
      role: m.role,
      content: m.content,
    }));
    setLatestMessages(cleaned);
    setMessageCount(messages.filter((m) => m.role === "user").length);
  }

  function handleGenerateClick() {
    setInterviewData({
      messages: latestMessages,
      completedAt: new Date().toISOString(),
    });
    router.push("/generate");
  }

  if (!wizardData) return null;

  return (
    <div className="flex flex-col h-[calc(100vh-57px)]">
      <div className="border-b border-border px-6 py-3 flex justify-between items-center">
        <div>
          <span className="text-sm text-secondary">
            Interview for <strong className="text-foreground">{wizardData.businessName}</strong>
          </span>
        </div>
        <button
          onClick={handleGenerateClick}
          disabled={messageCount < 3}
          className="px-4 py-1.5 rounded-full bg-accent text-white text-sm font-medium
            hover:opacity-80 disabled:opacity-30 transition-opacity"
        >
          Generate Knowledge Base
        </button>
      </div>

      <Chat
        endpoint="/api/interview"
        extraBody={{ wizardData }}
        initialAssistantMessage={true}
        onMessage={handleMessageUpdate}
      />
    </div>
  );
}
```

- [ ] **Step 3: Manually test the full wizard → interview flow**

Run: `npm run dev`
1. Fill out all 8 wizard steps
2. Click "Start Interview"
3. Verify the AI sends a first message acknowledging the wizard answers
4. Answer 3+ questions
5. Verify "Generate Knowledge Base" button enables after 3 user messages

- [ ] **Step 4: Commit**

```bash
git add components/chat.tsx app/interview/page.tsx
git commit -m "feat: build interview chat page

Multi-turn AI interview that reads wizard data from localStorage,
auto-sends first message, and tracks message count for generate button.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 7: Generate API Route

**Files:**
- Create: `app/api/generate/route.ts`

- [ ] **Step 1: Create the generation + file-writing API route**

Create `app/api/generate/route.ts`:

```ts
import { generateText } from "ai";
import { gateway } from "@ai-sdk/gateway";
import { buildGenerationPrompt } from "@/lib/prompts";
import type { WizardData, InterviewData, GeneratedFile } from "@/lib/types";
import fs from "fs";
import path from "path";

export async function POST(request: Request) {
  const body = await request.json();

  // Action: "generate" (default) or "write"
  if (body.action === "write") {
    return handleWrite(body);
  }

  return handleGenerate(body);
}

async function handleGenerate(body: {
  wizardData: WizardData;
  interviewData: InterviewData;
}) {
  const { wizardData, interviewData } = body;

  const transcript = interviewData.messages
    .map((m) => `${m.role === "assistant" ? "Interviewer" : "Owner"}: ${m.content}`)
    .join("\n\n");

  const prompt = buildGenerationPrompt(wizardData, transcript);

  const { text } = await generateText({
    model: gateway("openai/gpt-4o-mini"),
    prompt,
  });

  // Parse JSON response
  let files: GeneratedFile[];
  try {
    const parsed = JSON.parse(text);
    files = parsed.files;
  } catch {
    // Try to extract JSON from markdown fences
    const match = text.match(/```(?:json)?\s*([\s\S]*?)```/);
    if (match) {
      const parsed = JSON.parse(match[1]);
      files = parsed.files;
    } else {
      return Response.json({ error: "Failed to parse LLM response" }, { status: 500 });
    }
  }

  return Response.json({ files });
}

async function handleWrite(body: {
  action: "write";
  files: GeneratedFile[];
  outputDir: string;
}) {
  const { files, outputDir } = body;
  const resolvedDir = path.resolve(outputDir);

  // Ensure output directory exists
  fs.mkdirSync(resolvedDir, { recursive: true });

  const written: string[] = [];
  for (const file of files) {
    const filePath = path.join(resolvedDir, file.filename);
    fs.writeFileSync(filePath, file.content, "utf-8");
    written.push(filePath);
  }

  return Response.json({ written });
}
```

- [ ] **Step 2: Verify route compiles**

Run: `npm run dev`
Expected: No compilation errors.

- [ ] **Step 3: Commit**

```bash
git add app/api/generate/route.ts
git commit -m "feat: add generate API route

Handles two actions: 'generate' (LLM creates markdown files from
wizard + interview data) and 'write' (saves files to disk).

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 8: Generate Preview UI

**Files:**
- Create: `components/file-preview.tsx`
- Create: `app/generate/page.tsx`

- [ ] **Step 1: Create FilePreview component**

Create `components/file-preview.tsx`:

```tsx
"use client";

import { useState } from "react";
import type { GeneratedFile } from "@/lib/types";

interface FilePreviewProps {
  files: GeneratedFile[];
  onUpdate: (index: number, content: string) => void;
}

export function FilePreview({ files, onUpdate }: FilePreviewProps) {
  const [activeTab, setActiveTab] = useState(0);
  const [editing, setEditing] = useState<number | null>(null);

  return (
    <div className="border border-border rounded-xl overflow-hidden">
      {/* Tab bar */}
      <div className="flex border-b border-border overflow-x-auto bg-surface">
        {files.map((file, i) => (
          <button
            key={file.filename}
            onClick={() => {
              setActiveTab(i);
              setEditing(null);
            }}
            className={`px-4 py-2.5 text-xs font-mono whitespace-nowrap transition-colors ${
              activeTab === i
                ? "bg-background text-foreground border-b-2 border-accent"
                : "text-secondary hover:text-foreground"
            }`}
          >
            {file.filename}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="p-4">
        {editing === activeTab ? (
          <div>
            <textarea
              value={files[activeTab].content}
              onChange={(e) => onUpdate(activeTab, e.target.value)}
              className="w-full h-80 bg-surface border border-border rounded-lg p-3 font-mono text-xs text-foreground resize-y focus:outline-none focus:border-accent"
            />
            <button
              onClick={() => setEditing(null)}
              className="mt-2 text-xs text-accent hover:underline"
            >
              Done editing
            </button>
          </div>
        ) : (
          <div>
            <button
              onClick={() => setEditing(activeTab)}
              className="mb-3 text-xs text-secondary hover:text-foreground transition-colors"
            >
              Edit raw markdown
            </button>
            <pre className="whitespace-pre-wrap text-sm text-foreground/90 font-mono leading-relaxed">
              {files[activeTab].content}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create the generate page**

Create `app/generate/page.tsx`:

```tsx
"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { getWizardData, getInterviewData, clearAll } from "@/lib/storage";
import { FilePreview } from "@/components/file-preview";
import type { GeneratedFile } from "@/lib/types";

export default function GeneratePage() {
  const router = useRouter();
  const [files, setFiles] = useState<GeneratedFile[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedPaths, setSavedPaths] = useState<string[] | null>(null);
  const [outputDir, setOutputDir] = useState("./output/content");

  useEffect(() => {
    const wizardData = getWizardData();
    const interviewData = getInterviewData();

    if (!wizardData || !interviewData) {
      router.push("/");
      return;
    }

    fetch("/api/generate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ wizardData, interviewData }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.error) throw new Error(data.error);
        setFiles(data.files);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [router]);

  function handleUpdate(index: number, content: string) {
    setFiles((prev) =>
      prev ? prev.map((f, i) => (i === index ? { ...f, content } : f)) : null
    );
  }

  async function handleSave() {
    if (!files) return;
    setSaving(true);
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "write", files, outputDir }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      setSavedPaths(data.written);
      clearAll();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16 text-center">
        <p className="text-secondary">Generating your knowledge base...</p>
        <p className="text-xs text-tertiary mt-2">This may take 10-20 seconds.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16">
        <p className="text-red-500">Error: {error}</p>
        <button onClick={() => router.push("/")} className="mt-4 text-sm text-accent hover:underline">
          Start over
        </button>
      </div>
    );
  }

  if (savedPaths) {
    return (
      <div className="max-w-xl mx-auto px-6 py-16">
        <h2 className="text-xl font-semibold text-foreground">Knowledge base generated!</h2>
        <p className="mt-2 text-secondary">Files written to:</p>
        <ul className="mt-3 space-y-1">
          {savedPaths.map((p) => (
            <li key={p} className="text-sm font-mono text-foreground/80">{p}</li>
          ))}
        </ul>
        <div className="mt-6 p-4 bg-surface border border-border rounded-xl">
          <p className="text-sm text-secondary">
            Next step: copy these files to your portfolio project's <code className="text-foreground">content/</code> directory and run:
          </p>
          <code className="block mt-2 text-sm font-mono text-foreground">
            npx tsx scripts/index-content.ts
          </code>
        </div>
        <button
          onClick={() => {
            clearAll();
            router.push("/");
          }}
          className="mt-6 text-sm text-accent hover:underline"
        >
          Start a new knowledge base
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto px-6 py-12">
      <h2 className="text-xl font-semibold text-foreground">Preview your knowledge base</h2>
      <p className="mt-1 text-sm text-secondary">
        Review each file. Edit if needed, then save.
      </p>

      <div className="mt-6">
        <FilePreview files={files!} onUpdate={handleUpdate} />
      </div>

      <div className="mt-6 flex items-end gap-3">
        <div className="flex-1">
          <label className="text-xs text-tertiary uppercase tracking-wide">Output directory</label>
          <input
            type="text"
            value={outputDir}
            onChange={(e) => setOutputDir(e.target.value)}
            className="mt-1 w-full bg-surface border border-border rounded-lg px-3 py-2 text-sm font-mono text-foreground focus:outline-none focus:border-accent"
          />
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-6 py-2 rounded-full bg-foreground text-background text-sm font-medium
            hover:opacity-80 disabled:opacity-50 transition-opacity"
        >
          {saving ? "Saving..." : "Save & Done"}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: End-to-end manual test**

Run: `npm run dev`
1. Go through all 8 wizard steps with real data (use your portfolio as the test case)
2. Complete the AI interview (answer at least 3 questions, then click Generate)
3. Verify markdown files are generated and shown in the preview
4. Edit one file to confirm editing works
5. Click "Save & Done" and verify files appear in `./output/content/`
6. Verify the generated files have proper frontmatter and `##` sections

- [ ] **Step 4: Commit**

```bash
git add components/file-preview.tsx app/generate/page.tsx
git commit -m "feat: build generate preview page

Shows generated markdown files in a tabbed preview with inline
editing. Saves to disk via API route.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```

---

### Task 9: Polish and Final Verification

**Files:**
- Modify: `app/layout.tsx` (add navigation state)
- Create: `output/content/.gitkeep`

- [ ] **Step 1: Add .gitkeep for output directory**

```bash
mkdir -p output/content
touch output/content/.gitkeep
echo "output/content/*.md" >> .gitignore
```

- [ ] **Step 2: Full end-to-end test with portfolio persona**

Run through the entire flow using your actual portfolio data:
1. Business name: your name
2. What you do: UI/UX design
3. Ideal customer: describe who hires you
4. Top 3 things: your actual differentiators
5. Common Q&A: use the espresso question or design process
6. Differentiator: what you said in personality.md
7. Boundaries: what you don't do
8. Voice: pick your style, write an example

Complete the interview. Generate files. Compare the output against your hand-written `content/*.md` files in simplechatportfolio. Ask yourself:
- Did the bootstrapper capture the identity layer?
- Do the generated files have the same frontmatter structure?
- Would your existing chunker handle these files correctly?

- [ ] **Step 3: Commit final state**

```bash
git add -A
git commit -m "feat: complete knowledge base bootstrapper v1

Full wizard → interview → generate pipeline. Outputs content/*.md
files compatible with the simplechatportfolio RAG indexing script.

Co-Authored-By: Claude Opus 4.6 <noreply@anthropic.com>"
```
