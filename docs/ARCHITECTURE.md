# Architecture

How the parts of Plainly fit together, for anyone reading the code for the first time. The [README](../README.md) shows how to run it, [CONFIGURATION.md](CONFIGURATION.md) lists every setting, and [TROUBLESHOOTING.md](TROUBLESHOOTING.md) helps with setup problems.

Each part below has a status: **Implemented** (works end to end) or **Optional** (implemented, and switched on by an environment variable). Every diagram is followed by the files it was drawn from.

## The parts

```mermaid
flowchart LR
  subgraph browser["Browser"]
    pages["Pages and components<br/>src/app, src/components"]
    ingest["File reading and OCR<br/>src/lib/client/ingest.ts"]
    redact["Masking<br/>src/lib/analysis/redact.ts"]
    rulesB["Rules engine fallback<br/>src/lib/analysis"]
    store[("Reports and vault<br/>src/lib/client")]
  end
  subgraph server["Next.js server on Render"]
    routes["API routes<br/>src/app/api"]
    rules["Rules engine<br/>src/lib/analysis/engine.ts"]
    llm["AI layer and number guard<br/>src/lib/llm"]
    limit["Rate limits<br/>src/lib/server/rate-limit.ts"]
  end
  model["AI model<br/>Claude, Sarvam or OpenAI-compatible"]
  sarvam["Sarvam AI"]
  neo[("Neo4j")]
  wolfram["Wolfram|Alpha"]

  pages --> ingest --> redact
  redact -- "POST /api/analyze" --> routes
  redact -.-> rulesB
  pages --> store
  routes --> limit
  routes --> rules
  routes --> llm
  llm -.-> model
  routes -.-> sarvam
  routes -.-> neo
  routes -.-> wolfram
```

Sources: `src/components/analyzer/workspace.tsx`, `src/app/api/analyze/route.ts`, `src/lib/llm/provider.ts`, `src/lib/llm/enhance.ts`, `src/lib/sarvam.ts`, `src/lib/scam-graph.ts`, `src/app/api/compute/route.ts`.

- **Browser.** Reads PDFs with unpdf and photos with tesseract.js (`src/lib/client/ingest.ts`), masks personal data (`src/lib/analysis/redact.ts`), and keeps reports in `sessionStorage` and saved documents in `localStorage`. If the server call fails, the same rules engine runs in the browser (`src/components/analyzer/workspace.tsx`, `analyzeText`).
- **Rules engine.** Deterministic and tested. Classifies the document, finds dates (including "within 30 days of the notice date"), amounts and their kind, 29 clause rules, duplicate charges and more than 70 scam warning signs, and keeps the exact quote and offsets for each finding (`src/lib/analysis/engine.ts`, `extract.ts`, `risks.ts`, `scam.ts`). A fixed table of word weights (`wording.ts`), learned from the example texts in `eval/`, can also raise "no signs" to "be careful".
- **AI layer.** Optional. Rewrites the title, summary, bottom line, actions and questions in the reader's language and reading level, rewrites flag wording, and adds flags the rules missed (`src/lib/llm/enhance.ts`). It cannot remove a rules finding. An added flag is kept only if its quote appears in the document word for word, and any AI field that mentions a number found in neither the document nor the rules findings is replaced by the rules text (`guardNumbers`, `src/lib/llm/numbers.ts`).
- **Providers.** `getProvider` (`src/lib/llm/provider.ts:24`) picks Claude through the Anthropic SDK, then any OpenAI-compatible endpoint, then Sarvam's `sarvam-105b`, depending on which keys are set and `LLM_PROVIDER`.

| Folder | What it holds | Status |
| --- | --- | --- |
| `src/app` | Pages and the root layout with the theme and language boot script | Implemented |
| `src/app/api` | Nine JSON routes: analyze, ask, letter, compute, translate, speak, listen, scam-graph lookup and report, status | Implemented |
| `src/lib/analysis` | Masking, extraction, clause rules, scam scoring, engine, tests | Implemented |
| `src/lib/llm` | Provider interface, AI layer, number guard | Optional |
| `src/lib/sarvam.ts` | Translation (`sarvam-translate:v1`), speech (`bulbul:v3`), transcription (`saaras:v3`) | Optional |
| `src/lib/scam-graph.ts` | Neo4j reads and writes for the community scam graph | Optional |
| `src/lib/client` | File reading, vault, report storage, encrypted backup, example documents | Implemented |
| `src/components` | App shell (sidebar, top bar, ⌘K menu), report, overview, vault, compare, content pages | Implemented |

## Context

Who uses Plainly and which outside services it talks to.

```mermaid
flowchart LR
  reader["Reader<br/>a person with a document"]
  helper["Helper<br/>family member or caseworker"]
  partner["Partner site<br/>embed.js"]
  subgraph sys["Plainly"]
    web["Web app<br/>plainly.pallabdas.me"]
  end
  model["Claude, Sarvam or<br/>OpenAI-compatible model"]
  sarvam["Sarvam AI"]
  neo[("Neo4j Aura")]
  wolfram["Wolfram|Alpha"]

  reader --> web
  helper -. "masked summary by WhatsApp, SMS or email" .-> reader
  partner --> web
  web -.-> model
  web -.-> sarvam
  web -.-> neo
  web -.-> wolfram
```

*System context: Plainly and the outside services it calls. All four services are optional.*

| Outside service | Data sent | When |
| --- | --- | --- |
| AI model | Masked document text and the rules findings | Analyze with AI on (`src/app/api/analyze/route.ts`), Ask (`src/app/api/ask/route.ts`), Letter (`src/app/api/letter/route.ts`) |
| Sarvam AI | Masked text to translate or read aloud; a voice recording to transcribe | Indian-language bar, read aloud and voice questions (`src/app/api/translate`, `speak`, `listen`) |
| Neo4j | Link domains, sender domains and HMAC-hashed phone numbers from a message the person reports as a scam | Report a scam and the lookup on scam reports (`src/app/api/scam-graph/*`) |
| Wolfram\|Alpha | An arithmetic expression, no document text | Check the math (`src/app/api/compute/route.ts`) |

## Main request

What happens when a reader opens a document.

```mermaid
sequenceDiagram
  autonumber
  actor R as Reader
  participant B as Browser
  participant A as POST /api/analyze
  participant E as Rules engine
  participant M as AI model
  R->>B: Drop a PDF, photo or text
  B->>B: Read text (unpdf or tesseract.js)
  B->>B: Mask personal data
  B->>B: analyzeWithRules, save, open /report/id
  B->>A: Masked text, language, reading level, today
  A->>A: Rate limit, validate with zod, mask again
  A->>E: analyzeWithRules
  E-->>A: Findings with quotes
  opt A model key is set and AI is on
    A->>M: Masked text and findings
    M-->>A: Rewritten explanation and extra flags
    A->>A: Keep flags whose quote is in the text, replace fields with unknown numbers
  end
  A-->>B: Analysis and masked text
  B->>B: Swap the AI wording into the open report
```

Sources: `src/components/analyzer/workspace.tsx`, `src/app/api/analyze/route.ts`, `src/lib/llm/enhance.ts`, `src/lib/client/report-store.ts`.

The report is on screen before the request is sent. If the AI call fails, or the route cannot be reached, the report stays as it is and shows a banner with **Try AI again**.

The AI gives a second opinion on scams (`secondOpinion` in `src/lib/llm/enhance.ts`). It can raise the verdict by one step when it quotes the message word for word. It can never lower it.

## Practice

`src/lib/rehearse.ts` turns a report into a phone call: who is on the other end, the points worth raising, and what the other side says next. It runs in the browser. When an AI key is set, `POST /api/rehearse` may reword the scripted line so that it answers what the caller said. The scripted line is used if the model is slow, fails, or writes a number that is not in the conversation. `src/lib/drill.ts` holds the messages for "Real or scam?".

## Sharing and offline use

`public/sw.js` is registered in production only. It does two jobs:

- **Sharing.** The web app manifest names `/share` as a share target. The service worker receives that request on the device, keeps the text or files in a local cache, and opens `/app`, which reads them once and deletes them. If the worker is not running, `src/app/share/route.ts` answers without reading the body and asks the reader to add the document again.
- **Offline.** Pages are fetched from the network first and kept for later. A report address with no connection falls back to the static `/report` page, which reads the report from the browser.

## Data model

Plainly has no database of its own documents. Everything the reader creates stays in their browser under these keys:

| Key | Storage | What it holds | Written by |
| --- | --- | --- | --- |
| `plainly.report.<id>` | sessionStorage | One report: analysis, masked text, options | `src/lib/client/report-store.ts` |
| `plainly.reports.index` | sessionStorage | The last eight reports in this tab | `src/lib/client/report-store.ts` |
| `plainly.vault.v1` | localStorage | Saved documents with status, notes and dates (up to 100) | `src/lib/client/vault.ts` |
| `plainly.done.<report>` | localStorage | Ticked checklist items | `src/components/analyzer/report-overview.tsx` |
| `plainly.calls.<report>` | localStorage | The call log | `src/components/analyzer/call-section.tsx` |
| `plainly.theme`, `plainly.uiLang`, `plainly.textSize` | localStorage | Preferences, applied before first paint | `src/lib/boot-scripts.ts` |

```mermaid
erDiagram
  VAULT_ENTRY ||--|| ANALYSIS : holds
  ANALYSIS ||--o{ DEADLINE : has
  ANALYSIS ||--o{ MONEY_ITEM : has
  ANALYSIS ||--o{ RISK : has
  ANALYSIS ||--o{ ACTION : has
  ANALYSIS ||--|| SCAM_ASSESSMENT : has
  VAULT_ENTRY {
    string id
    string savedAt
    string status "open, paid, disputed, done"
    string notes
    string text "masked"
  }
  DEADLINE {
    string date "YYYY-MM-DD"
    string label
    string severity
  }
  MONEY_ITEM {
    number amount
    string currency
    string kind "due, charge, credit, fee, rate, limit"
  }
  RISK {
    string rule
    string severity
    string quote
  }
```

Sources: `src/lib/analysis/types.ts`, `src/lib/client/vault.ts`.

The optional Neo4j scam graph stores `(:Report)-[:MENTIONS]->(:Indicator)` and `(:Report)-[:SHOWS]->(:Signal)`. An indicator is a domain, a short link or a phone fingerprint: the browser hashes the phone number with SHA-256 and the server hashes that again with an HMAC secret before storing it (`src/lib/indicators.ts`, `src/lib/scam-graph.ts:67`).

## Deployment

```mermaid
flowchart LR
  dev["Developer"] -- "git push main" --> gh["GitHub<br/>PDGamerSG/plainly"]
  gh -- "auto deploy" --> render["Render web service<br/>Node 22, Starter, Singapore"]
  dns["Namecheap DNS<br/>CNAME plainly"] --> render
  render -- "health check" --> status["/api/status"]
```

Sources: `render.yaml`.

Render runs `npm ci && npm run build`, then `npm start`. Secrets are set in the Render dashboard (`sync: false` in `render.yaml`). See [the deployment notes](operations/deployment.md).
