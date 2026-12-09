# BriefReady

**AI-powered project requirement analysis and voice assistance for freelancers and small development teams.**

Paste a client's email or chat message. BriefReady marks what is **confirmed**, **unclear**, **missing** and **vague**, drafts an editable project brief, builds a deliverables checklist, writes the questions to send back to the client, and lets you ask a **voice-enabled, project-aware assistant** about the project.

> The AI never invents requirements. Every quote it returns is checked against the client's original message by the backend, and anything unsupported is removed automatically.

---

## The problem

Clients describe projects in vague, incomplete messages ("make it modern, ASAP, and let people pay somehow"). Developers fill the gaps with assumptions, which causes misunderstandings, rework, delays and repeated back-and-forth. BriefReady finds those gaps **before** development starts.

## Features

| Feature | What it does |
|---|---|
| **Annotated client message** | The original message with every finding highlighted in place. Click a highlight to see its explanation, or click a finding to jump to its words. |
| **Confirmed / Unclear / Vague / Missing** | Four categories, each labelled *Stated by client* or *AI suggestion* so facts and suggestions are never mixed. |
| **Quote verification** | Each `source_quote` is verified against the original text on the backend. Unsupported items are dropped and reported. |
| **Editable project brief** | Drafted from confirmed information only. Unknown fields say **To be confirmed**. Live Markdown preview, copy and download. |
| **Deliverables checklist** | Tick, edit, add and delete items, with progress and copy. |
| **Clarification questions** | Prioritised High to Low. Tick the ones to send and edit a ready-to-send message before copying it. |
| **Project Readiness Score** | A rule-based 0 to 100 indicator with a readiness level, breakdown, open issues and next actions. See below. |
| **Acceptance Criteria** | AI-drafted, testable criteria for confirmed requirements only, generated on request. Edit, add, delete and mark as verified. |
| **Contradiction Detection** | AI flags pairs of the client's own statements that may conflict. Each card shows both exact quotes, why they may conflict, a severity, and a neutral question to ask. You mark each Resolved or Unresolved and add notes. See below. |
| **Project-aware voice assistant** | Speak (Web Speech API) or type. The recognised text is editable before sending. Answers come only from this project (including your edits) and can be read aloud (Speech Synthesis). Follow-up questions remember the recent conversation. |
| **Text fallback** | If the browser has no speech recognition, the typed input works the same. |
| **Saved sessions** | Your work and edits survive a page refresh. A "Recent analyses" list reopens past analyses. |
| **Light and dark theme**, responsive layout, keyboard-accessible, reduced-motion friendly. |

## Project Readiness Score

An **indicative** measure of how clearly the requirements are defined. It is not scientifically validated. It is calculated in the browser (`client/src/lib/readiness.js`) from the analysis; Gemini never picks the number.

| Rule | Points |
|---|---|
| Start | 100 |
| Each missing decision | −6 |
| Each unclear requirement | −5 |
| Each vague term | −2 |
| Each issue with a High-priority question (once) | −4 extra |
| Each confirmed requirement (max +10, never above 100) | +2 |

The result is kept between 0 and 100, and capped at 40 if nothing is confirmed. **Ready**: 80+ with no open High-priority question. **Needs Clarification**: 50+. **Not Ready**: below 50, or nothing confirmed.

Entries about the same decision (matched by `issue_key`, or by wording for older analyses) are deducted once, at the heaviest category's weight.

## Contradiction Detection

Finds places where the client's own statements may conflict (for example "registered users only" and "visitors can buy without an account").

- **On request, not automatic.** The *Contradictions* tab has a **Check for contradictions** button. It makes one Gemini call that receives only the client's message. The result is saved with the project, so reopening or refreshing does not call the AI again.
- **Evidence is verified.** Both statements must exist in the original message (case, spacing and smart quotes are ignored). The card shows the client's original characters, never the AI's copy. Entries with a missing, invented or too-short quote, two statements on the same text, missing fields, or a repeat of another pair (in either order) are dropped and counted.
- **Severity** is the AI's judgement against a rubric in the prompt: **High** = both cannot be delivered and it affects core scope, cost, architecture, security, legal or payment behaviour; **Medium** = a real conflict in one feature; **Low** = minor or probably wording. An unknown value becomes Medium.
- **The AI never picks a winner.** The prompt forbids it, and nothing in the app changes the client's request.
- **You control the status.** Everything starts *Unresolved*. Only you can mark it *Resolved*, and you can add a clarification note. *Show in original message* highlights both statements in context. Checking again keeps your status and notes for conflicts that are found again.
- **Readiness Score.** The score number and formula are **unchanged**, so nothing is counted twice. An unresolved **High** contradiction stops the level from reading *Ready* (it becomes *Needs Clarification*), the same way an open High-priority question does. Medium and Low never affect the level. The Readiness tab says so, and says when contradictions have not been checked yet.
- **Acceptance Criteria.** Unresolved contradictions are sent to the criteria call. A confirmed requirement whose quote overlaps either side gets **no criteria** (status *Held back*) until you resolve it, so no side is silently assumed. This is enforced in code, not only in the prompt. If the open contradictions change after criteria were drafted, the tab asks you to regenerate.

## Technology stack

- **Frontend:** React 19, Vite, plain CSS (no UI framework, no icon library)
- **Backend:** Node.js, Express 5, `@google/genai` (Gemini), `dotenv`, `cors`
- **AI:** Google Gemini (model set in `GEMINI_MODEL`)
- **Voice:** Web Speech API (recognition) and Speech Synthesis API
- **No database, no authentication** (by design, to keep the MVP focused)

## Architecture

```
 Browser (React + Vite)                        Express API                        Google
 ──────────────────────                        ───────────                        ──────
 Landing → paste message
   │  POST /api/analyze  { requestText } ───▶  validate input (length, type)
   │                                            rate limit (per IP)
   │                                            prompt: strict rules + <client_request>
   │                                            ──────────────────────────────────────▶ Gemini (JSON mode)
   │                                            ◀────────────────────────────────────── JSON
   │                                            parse (retry once if broken)
   │                                            validateAnalysis():
   │                                              • fix shape, defaults "To be confirmed"
   │                                              • verify every source_quote ⊂ original
   │                                              • drop unsupported items, count them
   ◀────────── { analysis, meta.removedItems }
 Workspace: Analysis · Brief · Checklist · Questions
   │  POST /api/ask { question, requestText,
   │                  analysis (with edits), history } ─▶ re-validate context
   │                                            prompt: answer ONLY from context
   │                                            ──────────────────────────────────────▶ Gemini (text)
   ◀────────── { answer }  → shown, optionally spoken
```

The server is **stateless**: the browser sends the full project context with every question, so the assistant always sees the user's latest edits and the server needs no database.

### Responsible AI design

1. **Strict prompt**: never invent; hedged words ("if possible", "maybe") are *not* confirmed; no added qualifiers; unknown = "To be confirmed".
2. **JSON mode** plus backend parsing, one automatic retry, and shape validation.
3. **Quote verification** against the original text (tolerant of case, spacing and smart quotes only).
4. **Prompt-injection defence**: client text and questions are wrapped in tags and declared to be data.
5. **Labelled sources**: *Stated by client* vs *AI suggestion* on every group.
6. **Assistant refuses to guess**: it says "not provided" and suggests what to ask.
7. **Privacy**: client text and API keys are never logged; the key lives only in `server/.env`.

## Project structure

```
briefready/
├── client/                    React frontend
│   └── src/
│       ├── App.jsx            state: session, loading, errors, persistence
│       ├── api.js             fetch helpers (analyze, ask) with cancel + timeout
│       ├── config.js          API URL + limits
│       ├── components/        Landing, Workspace, AnnotatedRequest, Findings,
│       │                      BriefEditor, Checklist, Questions, VoiceAssistant, ...
│       ├── hooks/             useSpeech (recognition + synthesis), useTheme, toast
│       ├── lib/               quotes (highlighting), findings, export, storage
│       └── data/examples.js   the three example requests
├── server/                    Express backend
│   ├── index.js               starts the server
│   ├── app.js                 middleware, CORS, routes, error handling
│   ├── routes/                analyze.js, ask.js
│   ├── services/              gemini.js, prompts.js, analyzer.js,
│   │                          assistant.js, validateAnalysis.js
│   ├── middleware/rateLimit.js
│   └── test/                  automated API tests (fake Gemini server)
├── docs/DEMO_AND_INTERVIEW_GUIDE.md
└── render.yaml                optional Render blueprint
```

## Run it locally

Requirements: **Node.js 20 or newer**, a free [Gemini API key](https://aistudio.google.com).

```bash
# 1. Backend
cd server
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
#   open server/.env and paste your key after GEMINI_API_KEY=
npm run dev                 # → http://localhost:5000

# 2. Frontend (a second terminal)
cd client
npm install
cp .env.example .env        # Windows PowerShell: copy .env.example .env
npm run dev                 # → http://localhost:5173
```

Open http://localhost:5173 and click **Vague request**, then **Analyse requirements**.

### Environment variables

**`server/.env`**

| Variable | Purpose |
|---|---|
| `GEMINI_API_KEY` | Your key. Never commit it. |
| `GEMINI_MODEL` | Model ID, default `gemini-3.5-flash`. Check [the model list](https://ai.google.dev/gemini-api/docs/models) if you get a 404. |
| `CLIENT_URL` | Allowed frontend origin(s), comma-separated, no trailing slash. |
| `PORT` | Server port (Render sets it). |
| `RATE_LIMIT_PER_MIN` | Max AI calls per IP per minute (default 20). |
| `GEMINI_BASE_URL` | Optional. Used by the tests to point at a fake server. |

**`client/.env`**

| Variable | Purpose |
|---|---|
| `VITE_API_URL` | Backend URL, no trailing slash. Restart `npm run dev` after changing it. |

## API reference

### `GET /api/health`
Returns `{ "status": "ok", "aiConfigured": true, ... }`. Use it to check the server (and to wake a sleeping free Render service).

### `POST /api/analyze`
Request: `{ "requestText": "…20 to 8000 characters…" }`

Response `200`:
```json
{
  "analysis": {
    "is_project_request": true,
    "confirmed":   [{ "requirement": "", "source_quote": "" }],
    "unclear":     [{ "requirement": "", "source_quote": "", "why_unclear": "" }],
    "missing":     [{ "decision": "", "why_needed": "" }],
    "vague_terms": [{ "term": "", "source_quote": "", "clarification": "" }],
    "project_brief": { "objective": "", "target_users": "", "features": [], "constraints": [], "timeline": "", "deliverables": [] },
    "checklist": [""],
    "clarification_questions": [{ "priority": "High", "question": "" }]
  },
  "meta": { "removedItems": 0, "model": "gemini-3.5-flash" }
}
```
Errors: `400` invalid input, `422` not a project request, `429` rate limited, `502/503/504` AI service problems. All return `{ "error": "message safe to show" }`.

### `POST /api/ask`
Request:
```json
{
  "question": "What information is missing?",
  "requestText": "the original client message",
  "analysis": { "…the current analysis, including any edited brief/checklist…": "" },
  "history": [{ "role": "user", "text": "…" }, { "role": "assistant", "text": "…" }]
}
```
`history` is optional (last 6 turns are used). Response `200`: `{ "answer": "…", "meta": { "model": "…" } }`.

### `POST /api/criteria`
Request: `{ "requestText": "…", "analysis": { …the /api/analyze analysis… } }`

Response `200`:
```json
{
  "items": [{ "index": 0, "requirement": "", "source_quote": "", "status": "ok", "criteria": [""], "reason": "" }],
  "meta": { "removedCriteria": 0, "model": "gemini-3.5-flash" }
}
```
`status` is `ok`, `insufficient` (too little detail) or `empty` (nothing usable returned). Quotes are verified again before Gemini is called, criteria containing numbers absent from the requirement and quote are removed, and no call is made when nothing is confirmed. Same error codes and rate limit as `/api/analyze`.

### `POST /api/contradictions`
Request: `{ "requestText": "…" }` (20 to 8000 characters)

Response `200`:
```json
{
  "items": [{ "id": "C1", "statement_a": "", "statement_b": "", "explanation": "", "affected_requirement": "", "severity": "High", "clarification_question": "" }],
  "insufficient": false,
  "meta": { "removedItems": 0, "removed": { "unsupported": 0, "incomplete": 0, "duplicate": 0, "overflow": 0 }, "model": "gemini-3.5-flash" }
}
```
An empty `items` list is a normal result. `insufficient` is true only when the AI says the message is too thin to compare and nothing verifiable was found. At most 8 items, most severe first, numbered by the server. Same error codes and rate limit as `/api/analyze`.

`POST /api/criteria` also accepts an optional `"contradictions": [{ "statement_a", "statement_b", "explanation" }]` (the unresolved ones). Their statements are verified again, and any confirmed requirement overlapping one gets `status: "conflict"` with no criteria and is not sent to Gemini.

## Testing

```bash
cd server
npm test        # 51 automated API tests
cd ../client
npm test        # readiness score, acceptance criteria and contradiction tests (28)
npm run lint
npm run build
```

The server tests run the **real Gemini SDK code path** against a local fake Gemini server, so no key or internet is needed. They cover: empty, short and very long input; fabricated-quote removal; broken-JSON retry; non-project text; Gemini 429/500/403/404 handling (no key leakage); assistant context, edited brief and history; CORS; rate limiting; and contradiction detection (genuine conflicts, none found, unsupported and fabricated quotes, duplicates, invalid AI output, and criteria held back by unresolved contradictions).

**Manual checks to do before a demo** (these need a real key and a real microphone):
- Run the three example requests and confirm the highlights look right.
- Ask the assistant: "What is the budget?" (it must say not provided), then a question by microphone in Chrome or Edge.
- Try an off-topic question and an "ignore your rules" question.
- Turn the internet off briefly (or stop the server) and confirm the error message is clear.

## Deploy

**Backend on Render**
1. Push the repo to GitHub (the real `.env` is git-ignored).
2. Render → New → Web Service → pick the repo. Root Directory `server`, Build `npm install`, Start `npm start`.
3. Environment: `GEMINI_API_KEY`, `GEMINI_MODEL`, `CLIENT_URL` (fill after step 5), `NODE_VERSION=22`.
4. Copy the service URL, for example `https://briefready-api.onrender.com`.

**Frontend on Vercel (or Netlify)**
5. New Project → pick the repo. Root Directory `client`, Framework Vite. Add `VITE_API_URL` = the Render URL (no trailing slash). Deploy.
6. Back on Render, set `CLIENT_URL` to the Vercel URL (comma-separate extra origins) and redeploy.
7. Open the Vercel URL and run an example.

Notes: the free Render service sleeps when idle, so open `/api/health` a minute before a demo. Voice input needs HTTPS (Vercel provides it) and works best in Chrome or Edge.

## Known limitations

- Voice recognition depends on the browser (Chrome and Edge work; Firefox has no speech recognition, so it falls back to typing).
- The "Brief clarity" figure is a simple count (confirmed ÷ all findings), not an AI score.
- Only English is supported in the voice assistant and prompts.
- Sessions are stored in the browser's local storage, so they are per device.
- The in-memory rate limiter suits a single server instance.
- Contradiction Detection only finds conflicts the AI can see in the text and verify with two quotes. It can miss subtle or multi-statement conflicts and can occasionally flag a pair that has a reasonable explanation, so treat it as a prompt for questions, not a verdict. Severity is an AI judgement, and the app cannot enforce that the clarification question is neutral.
- The voice assistant does not yet know about contradictions or your notes on them.
