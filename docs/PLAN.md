# Plainly: research, product plan and roadmap

## 1. The hackathon

**Dev Winter of Creativity** (Devpost, organised by Hackspire AI). Online, multidisciplinary.
Submissions close **9 December 2026, 5:00 pm EST**. Judging runs 27 to 28 December, winners on 30 December.

- Judging criteria listed on the page: **Presentation, Problem Solving, Creativity**. The overview also
  names originality, implementation quality, practical relevance and overall presentation.
- Awards: overall top 3, ten theme awards (AI/ML, Software, FinTech, Healthcare, Education,
  Cybersecurity, IoT, Sustainability, Design, Business) and a Top 25. One project may win in more
  than one category.
- Sponsors shown on the page: **Wolfram** and **IEEE**.
- Submission asks for: description (problem, users, solution, features, tech, difference from existing
  approaches, real-world relevance, status, future work), a working prototype, a source repository,
  screenshots, a demo video, and disclosure of third-party APIs and tools.

## 2. What won before

The same organiser ran **Dev Season of Code**. Its published winners:

| Place | Project | What it was |
| --- | --- | --- |
| 1st | EcoQuest | Gamified sustainability app. Receipt scanning, AI shopping assistant, carbon data from Climatiq. Next.js, FastAPI, Supabase, Gemini. |
| 2nd | SentinelChain | Security-focused platform. |
| 3rd | Spodex | Cricket analytics. Player comparison, dream teams, interactive charts. React, Python. |
| Theme | Healix AI, FeedOne, NeuralEye, GhostNet, PromptGreen, Talk-Health, Bloom, Project Chronos, Anatroc, Cloud Climate Chain | Health, food surplus, vision, web recovery, green AI, and others. |

Patterns shared by the placed projects:

1. **A working end-to-end product**, not a pitch. Judges could click through it.
2. **One clear everyday problem** with a named user, explained in the first sentence.
3. **AI used for a specific job** (parse receipts, suggest swaps) and backed by a **real data source or API**
   (Climatiq, real cricket datasets) so results are credible.
4. **Social impact framing**: sustainability, health, safety.
5. **Clean, modern UI** with a single memorable interaction.
6. **Honest write-up**: inspiration, how it was built, challenges, what is next.

## 3. The idea: Plainly

> Understand any document before you sign or pay.

Upload a bill, lease, loan offer, medical statement, insurance letter, government notice or a
suspicious email or text. Plainly returns:

- a plain-language summary at the reading level you choose, in your language;
- every **deadline**, with the source sentence, exportable to your calendar;
- every **amount**, with checked arithmetic (Wolfram|Alpha when configured);
- **risk flags**: auto-renewal, arbitration, late fees, rate changes, duplicate charges, collections threats;
- a **scam score** with the exact signals that triggered it;
- **questions to ask** and a **ready-to-send reply** (dispute, itemized bill request, cancellation, appeal);
- a **deadline vault** that keeps every document's due dates in one timeline.

Personal data (names after salutations, emails, phone numbers, card numbers, bank and ID numbers)
is **masked on the device** before any text is sent to a model.

### Why this wins on the stated criteria

- **Problem solving**: a universal, costly, everyday problem. US consumers reported $12.5 billion in
  fraud losses in 2024, up 25% year on year (FTC). Billing errors, missed deadlines and auto-renewals
  add losses that are never reported.
- **Creativity**: evidence-linked findings (every claim highlights its source line), on-device
  redaction, a deterministic rules engine that works offline, and AI only where it adds value.
- **Presentation**: one flow that demos in under a minute with built-in sample documents.
- **Multi-theme eligibility**: AI/ML, FinTech, Healthcare, Cybersecurity, Software, Business, Social impact.

## 4. Market fit

| Segment | Pain | How Plainly serves it | Revenue |
| --- | --- | --- | --- |
| Individuals and caregivers | Confusing bills, contracts, letters | Free web app, vault, reminders | Freemium; Plus tier for unlimited docs, family sharing, email-in |
| Legal aid, NGOs, community centres | Caseworker time, language barriers | Bulk intake, multilingual output, checklists | Discounted team seats, grants |
| Banks, insurers, utilities, hospitals | Support calls from confused customers, complaint costs | Embeddable analysis API and widget | Per-call API pricing, enterprise contracts |
| HR and benefits platforms | Employees misread benefits and policies | White-label explainer | Per-seat licensing |

Competitive position: generic chatbots can summarise, but they do not extract structured deadlines and
amounts with source evidence, do not redact before sending, do not verify arithmetic and do not turn the
result into calendar entries and letters. Contract tools for lawyers are priced for firms, not households.

## 5. Architecture

```
Browser                                   Server (Next.js route handlers)
───────                                   ───────────────────────────────
PDF text (unpdf)  ─┐
Photo OCR (tesseract.js) ─┼─> text ─> redact PII ─> POST /api/analyze ─> rules engine (always)
Paste / samples  ─┘                                        └─> LLM provider (optional) ─> merge
                                                         POST /api/ask      grounded Q&A
Vault (localStorage) <── analysis                         POST /api/letter   reply drafts
ICS export, print, read aloud                             POST /api/compute  Wolfram|Alpha or local math
                                                         GET  /api/status   which providers are on
```

- **Rules engine** (`src/lib/analysis`): date and money extraction, document classification, a clause
  library of risk patterns and a scam signal model. Deterministic and unit-tested. Runs with no keys.
- **Model layer** (`src/lib/llm`): one interface, several providers. Anthropic Messages API, and any
  OpenAI-compatible endpoint (Groq, Cerebras, Gemini's OpenAI endpoint, OpenRouter, Llama API, local
  Ollama). Model output is validated with zod and merged with rules output; rules findings are never dropped.
- **Wolfram|Alpha** (sponsor): the LLM API endpoint checks money questions such as interest, totals and
  date differences. Local math is the fallback.
- **Storage**: none on the server. The vault lives in the browser.

## 6. Partner and API integrations

| Integration | Use | Cost |
| --- | --- | --- |
| Wolfram|Alpha LLM API | Verified calculations | Free developer AppID (limited monthly calls) |
| Anthropic API | Summaries, Q&A, letters | Paid, key via env |
| OpenAI-compatible providers (Groq, Cerebras, Gemini, OpenRouter, Llama API, Ollama) | Same, swappable | Several have free tiers |
| tesseract.js | On-device OCR | Free, open source |
| unpdf (pdf.js) | On-device PDF text | Free, open source |
| Web Speech API | Read summaries aloud | Free, built into browsers |

## 7. Roadmap

**Hackathon build (done in this repo)**
- Landing, analyzer workspace, sample documents
- Rules engine with tests, redaction, scam model
- LLM providers, grounded Q&A, letter drafting
- Wolfram compute, calendar export, vault, print view

**Next 3 months**
- Email-in address and WhatsApp intake
- Accounts with end-to-end encrypted sync
- Mobile app with camera capture
- Region packs (US, India, UK, EU): local rules for notices, tenant rights, consumer law references

**6 to 12 months**
- Team workspace for legal aid organisations
- Public analysis API and embeddable widget for banks, insurers and hospitals
- Bill negotiation assistant and itemized-bill request tracking

## 8. Risks and responsible use

- Not legal, medical or financial advice. The UI says so and links to help.
- Every finding cites its source text to reduce hallucination risk; model output cannot remove rule findings.
- PII is masked before model calls; nothing is stored on the server.
