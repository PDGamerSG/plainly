# Plainly

**Understand any document before you sign or pay.**

Plainly turns bills, leases, loan offers, medical statements, government notices and suspicious messages into plain language. It shows what you owe, what is due when, what looks wrong, whether it is a scam, and drafts the reply. Personal details are masked on your device before any text is analyzed.

**Live:** https://plainly.pallabdas.me

![Landing page](docs/screenshots/landing.jpg)

## Why

Paperwork is where people lose money quietly. US consumers reported a record **$15.9 billion** in fraud losses in 2025 (FTC), and 43% of US adults say they have received a medical or dental bill they believed was wrong (KFF). On top of that come billing errors nobody checked, auto-renewals nobody noticed, late fees from deadlines buried on page three, and appeals never filed because the letter was unreadable. The people hit hardest have the least time, the least legal help, and often a different first language.

## What it does

| | |
| --- | --- |
| **Reads anything** | PDFs (pdf.js), phone photos and screenshots (Tesseract OCR), pasted text. Multi-page letters from several photos, and OCR for Hindi, Bengali, Tamil, Telugu and five more scripts. All in the browser. |
| **Masks personal data first** | Names, emails, phones, card numbers (Luhn), SSN, Aadhaar (Verhoeff), PAN, IBAN, account IDs and addresses are masked before text leaves the device, and again on the server. |
| **Plain-language summary** | A one-line bottom line and a short summary, in 12 languages and three reading levels. |
| **Deadlines** | Every date with its purpose, including computed ones ("respond within 30 days", "60 days' notice before the term ends"). Export to any calendar with reminders. |
| **Money** | Every amount classified as due, charge, credit, fee or rate. In statement tables, a "You may owe" or "Amount due" column is read as the amount due. |
| **Risk flags** | 27 clause patterns (auto-renewal, arbitration, collections, rate jumps, early termination fees, out-of-network charges, shut-off, eviction, repossession, court summons, hard-to-cancel terms...) and duplicate-charge detection. |
| **Scam check** | A 0-100 score from pressure tactics, threats, gift card and crypto requests, OTP requests, shortened and lookalike links. |
| **Report page** | Every analysis opens at `/report/<id>` with all sections on one page, a sticky section bar, at-a-glance tiles (amount, deadline countdown, flags, scam score), a readability score, a deadline timeline, a money bar and a to-do checklist that remembers ticks. |
| **Workbench layout** | App pages share a full-height sidebar (workspace, the open report's sections with live highlighting, recent reports) and a top bar with breadcrumbs, search, language, text size and a light/dark switch. Light is the default. On phones the sidebar opens as a drawer. |
| **Overview** | `/dashboard`: totals across every saved document (amount asked for, next deadline, important flags, scams caught), a searchable documents table filtered by type, the most urgent steps and the dates coming up. |
| **Search everything** | Press ⌘K (Ctrl+K) to jump to a page, a saved document, a recent report or a sample, or to change theme, language and text size. |
| **Download the report** | Save the whole report as a Markdown file: bottom line, to-do checklist, dates and money tables, flags with the sentence each came from, scam check and questions to ask. |
| **Call script and log** | What to say when you phone the billing office, built from the findings, plus a log of who you spoke to and the reference number. |
| **Evidence for everything** | Each finding links to the exact sentence it came from, highlighted in the document panel. |
| **Ask** | Questions answered only from the document, with verified quotes. |
| **Reply letters** | Dispute a charge, request an itemized bill, ask for a payment plan, appeal, cancel, demand debt validation, report a scam. |
| **Check the math** | Recomputes totals, duplicate savings, interest and increases; verifies with Wolfram\|Alpha when connected. |
| **Payment plans** | Monthly payment, payoff date and total interest for the amount due, with a ready-to-send payment-plan proposal. |
| **Compare versions** | Old lease vs. renewal, last year's policy vs. this year's: every changed amount, rate and period marked worse or better, new risky terms, moved dates and a word-level diff. |
| **Words explained** | About 60 terms (deductible, APR, escrow, arbitration, garnishment...) found in the document and explained, each linked to where it appears. |
| **Where to get help** | Free official services for the document type in the US, UK, India and EU, with fraud reporting first for scams. |
| **Indian languages** | With Sarvam AI: read the result in 10 Indian languages, hear it read aloud, ask questions by voice, and use Sarvam's own model for the AI layer. |
| **Community scam graph** | With Neo4j: links, sender domains and hashed phone numbers from reported scams form a graph, so a new message shows "reported 14 times" and which numbers travel with that link. |
| **Vault** | Saved documents and one timeline of every upcoming date. Stored only in the browser, with backup and restore (optionally locked with a passphrase, AES-256-GCM). |
| **Hindi interface** | EN/हि switch for the whole app. With Sarvam connected, explanations, glossary and help text are in Hindi too. |
| **Explain a sentence** | Select any part of the document to get it explained in plain words, from the document only. |
| **Bill vs insurance** | Checks a provider's bill against the insurer's Explanation of Benefits and shows how much more it asks for, line by line. |
| **Insurance codes** | Explains 25 claim adjustment reason codes (CO-45, PR-2...) and flags amounts the provider should absorb. |
| **Loan-app threats** | Detects illegal recovery threats from Indian loan apps and points to RBI Sachet and the cyber crime portal. |
| **Scam library** | `/scams`: 12 scams common in the US and India, how they work, warning signs, what to do, and an example to analyze. |
| **Guides** | `/guides`: step-by-step help for medical bills, debt collectors, cancellations, paying a scammer, tax notices and leases. |
| **Ask someone** | Send a masked summary to family, a friend or a caseworker by WhatsApp, text or email before paying. |
| **Financial assistance** | For US hospital bills, checks income against the 2026 poverty guidelines and drafts the charity-care application. |
| **Embed widget** | One script tag adds an "Explain this" button to a bank, hospital or legal-aid site (see `/developers`). |
| **Share and install** | Share a masked plain-text summary with family or a caseworker. Installable as an app on phones and desktops. |
| **Accessible** | Read aloud, print view, keyboard friendly, reduced-motion support. |

![Findings linked to the source text](docs/screenshots/flags.jpg)

<p>
  <img src="docs/screenshots/scam-mobile.jpg" alt="Scam check on mobile" width="260" />
  <img src="docs/screenshots/vault.jpg" alt="Deadline vault" width="520" />
</p>

## How it works

```
Browser                                        Server (Next.js route handlers)
PDF text (unpdf) ─┐
Photo OCR (tesseract.js) ─┼─> text ─> mask PII ─> POST /api/analyze ─> mask again
Paste / samples ──┘                                     ├─> rules engine (always)
                                                        └─> AI model (optional) ─> merge
                                              POST /api/ask      grounded Q&A
                                              POST /api/letter   reply drafts
                                              POST /api/compute  Wolfram|Alpha
                                              POST /api/translate, /api/speak, /api/listen   Sarvam AI
                                              POST /api/scam-graph/lookup, /report           Neo4j
Compare (in browser), vault (localStorage), .ics export, share, print
```

The **rules engine** (`src/lib/analysis`) is deterministic and tested. It runs with no API keys and gives the reliable backbone: dates, amounts, clause risks, scam signals and the exact offsets of each quote.

The **AI layer** (`src/lib/llm`) is optional. It rewrites the explanation for the reader's language and reading level and adds risks the rules missed. It cannot remove a rules finding, and a model-proposed risk is kept only if its quote appears verbatim in the document. Providers:

- Claude through the official Anthropic SDK, with structured outputs and server-side refusal fallback (default model `claude-opus-5-5`)
- Any OpenAI-compatible endpoint: Groq, Cerebras, Gemini, OpenRouter, Llama API or a local Ollama. Several have free tiers.
- Sarvam AI's `sarvam-105b`, strong in Indian languages, using the same key as translation and voice

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000 and try a sample. It works with no keys.

To turn on more features, copy `.env.example` to `.env.local` and fill in any of:

```bash
ANTHROPIC_API_KEY=...          # Claude
OPENAI_COMPAT_BASE_URL=...     # or any OpenAI-compatible provider
OPENAI_COMPAT_API_KEY=...
OPENAI_COMPAT_MODEL=...
WOLFRAM_APP_ID=...             # free developer AppID
SARVAM_API_KEY=...             # Indian-language translation, voice and read-aloud
NEO4J_URI=...                  # community scam graph (Aura Free works)
NEO4J_PASSWORD=...
```

Each feature appears only when its key is set.

Other scripts: `npm test` (unit tests), `npm run lint`, `npm run build`.

## Deploy

Plainly runs on [Render](https://render.com) from this GitHub repo. `render.yaml` is a Render Blueprint: one Node web service on the Starter plan that builds `main` on every push (`npm ci && npm run build`, then `npm start`) and serves `plainly.pallabdas.me`.

1. In Render, choose **New > Blueprint** and connect this repo.
2. Fill in the secret values Render asks for (`ANTHROPIC_API_KEY`, `SARVAM_API_KEY`, `NEO4J_*`, `WOLFRAM_APP_ID`), or leave them empty to run on the rules engine alone.
3. Point a CNAME for your domain at the service's `onrender.com` address.

Any Node 20+ host works the same way: `npm ci && npm run build && npm start`, with `PORT` set by the host.

## API

The same engine is available as JSON for banks, insurers, hospitals and legal aid teams. See `/developers` in the app.

```bash
curl -X POST http://localhost:3000/api/analyze \
  -H "content-type: application/json" \
  -d '{"text":"Amount due: $842.17. You must respond within 30 days of the notice date.","language":"es","readingLevel":"simple"}'
```

## Project layout

```
src/lib/analysis/     redaction, extraction, clause rules, scam model, engine, tests
src/lib/llm/          provider interface and AI enhancement
src/lib/client/       in-browser file reading and the vault
src/lib/letters.ts    reply letter templates
src/lib/mathchecks.ts arithmetic checks
src/lib/compare.ts    version comparison and word diff
src/lib/glossary.ts   jargon glossary; src/lib/help.ts official help by region
src/lib/sarvam.ts     Sarvam translate, text-to-speech, speech-to-text
src/lib/scam-graph.ts Neo4j scam graph; src/lib/indicators.ts in-browser indicator hashing
src/app/api/          analyze, ask, letter, compute, translate, speak, listen, scam-graph, status
src/components/       landing, analyzer workspace, vault
docs/PLAN.md          research, market fit, architecture, roadmap
```

## Built with

Next.js 16, React 19, TypeScript, Tailwind CSS 4, shadcn/ui on Base UI, zod, unpdf (pdf.js), tesseract.js, the Anthropic TypeScript SDK, the Wolfram|Alpha LLM API, Sarvam AI, Neo4j, Sonner, Lucide icons, Vitest.

## Limits

Plainly explains documents. It is not legal, medical, tax or financial advice. Automatic masking catches common formats but is not perfect. OCR quality depends on the photo.

## License

MIT
