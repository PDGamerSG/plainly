# Plainly

**Team Plainly**

- Pallab Das
- Sriram X Gen-Z IITian
- Hydra Of Malice

Live link: [plainly.pallabdas.me](https://plainly.pallabdas.me/)

<p align="center">
  <img src="docs/images/hero.png" width="760"
       alt="Plainly's landing page with the headline 'Read the fine print. Plainly.' above a picture of a report: a hospital bill with $3,768.00 due, a deadline of March 14, two important flags and a charges table marking a CT scan as a possible duplicate">
</p>

Plainly explains bills, leases, loan offers, medical and insurance statements, government notices and suspicious messages in plain words. It shows what you owe, what is due when, what looks wrong and whether the message is a scam, then drafts the reply. It is built for people who get paperwork they cannot easily read: older adults, people reading in a second language, and the family members and caseworkers who help them. It was made for the Dev Winter of Creativity hackathon.

This repository holds the whole web app: the Next.js pages and API routes, a rules engine that reads documents without any AI key, an optional AI layer (Claude, Sarvam or any OpenAI-compatible model), Sarvam translation and voice for Indian languages, an optional Neo4j scam graph, the unit tests, and the Render deployment file.

## Features

| Feature | What it does |
| --- | --- |
| Reads any document | Takes a PDF, phone photos of a paper letter (OCR in the browser, with eight Indian scripts) or pasted text. Names, account, card, phone and ID numbers are masked on the device before anything is sent. |
| One report per document | Opens `/report/<id>` with a bottom line, the amount due, the next deadline, important flags with the exact sentence each came from, a scam score, a to-do checklist, a money breakdown and a deadline timeline. |
| Acts for you | Drafts ten kinds of reply letter (itemized bill, dispute, payment plan, appeal, debt validation and more), writes a phone script with a call log, works out a payment plan, and checks US hospital financial assistance against the 2026 poverty guidelines. |
| Answers questions | Answers questions about the document with quotes from it, explains any sentence you select, and explains 57 jargon terms and 25 insurance denial codes when it finds them. |
| Keeps track | Saves documents in the browser with a status (open, paid, disputed, done), notes, an encrypted backup and one calendar of every deadline. The Overview page totals what is owed and lists overdue and upcoming dates. |
| Compares | Shows what changed between two versions of a contract, and checks a hospital bill against the insurer's statement line by line. |
| Spots scams | Scores 20 scam signals, describes 12 common scams in the US and India with examples, and points to official reporting services in four regions. |
| Speaks your language | Explains in 12 languages at three reading levels, reads aloud, takes spoken questions in Indian languages, and switches the whole interface to Hindi. |

## How it works

The browser reads and masks the document, the server analyzes it with the rules engine and, when a key is set, an AI model, and the report stays in the browser.

```mermaid
flowchart TB
  visitor["Visitor<br/>browser"]
  subgraph browser["In the browser"]
    direction LR
    ingest["Read the file<br/>unpdf, tesseract.js"] --> mask["Mask personal data<br/>src/lib/analysis/redact.ts"]
    store[("Reports and vault<br/>sessionStorage, localStorage")]
  end
  subgraph app["Next.js app on Render"]
    direction LR
    api["API routes<br/>src/app/api"] --> rules["Rules engine<br/>src/lib/analysis"]
    api --> enhance["AI layer<br/>src/lib/llm"]
  end
  ai["AI model<br/>Claude, Sarvam or OpenAI-compatible"]
  sarvam["Sarvam AI<br/>translation and speech"]
  neo[("Neo4j<br/>community scam graph")]

  visitor --> ingest
  mask --> api
  api --> store
  enhance -.-> ai
  api -.-> sarvam
  api -.-> neo
```

The visitor's file is read and masked in the browser, then the masked text goes to `POST /api/analyze`. The server masks it again, runs the rules engine, and, when a model key is set, lets the AI layer rewrite the explanation and add findings it can quote from the document. The report comes back to the browser and is kept in `sessionStorage`, or in `localStorage` once saved. Dashed arrows are optional services that switch on with an environment variable. With none set the app runs on the rules engine alone, and if the server cannot be reached the same engine runs in the browser. [The architecture notes](docs/ARCHITECTURE.md) have the component diagram, the request flow and the data model.

## Screenshots

Taken from the app running locally (`npm run dev`, rules engine only, no API keys) in headless Chromium at 1440 × 900, light theme. The phone shot is 390 × 844.

<p align="center">
  <img src="docs/images/report.png" width="860"
       alt="A report for a hospital bill: the sidebar lists the report's sections, the main column shows the bottom line 'Don't pay yet. Ask for an itemized bill and question the duplicate charge first.', $3,768.00 due, a January 14, 2027 deadline and 3 of 4 flags important, and the document on the right highlights the duplicate CT scan">
  <br><em>A report: bottom line, amount due, deadline, flags, and the source document with the duplicate CT scan highlighted.</em>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/images/overview.png"
         alt="The Overview page with six example documents: $7,800.17 and ₹3,121.20 asked for, the next deadline December 17, 2026, a documents table with status labels and a to-do list"></td>
    <td width="50%"><img src="docs/images/compare.png"
         alt="Comparing a 2027 lease with its 2028 renewal: 8 clauses changed and 1 new, with rent, late fee, notice period and rent increase all marked worse"></td>
  </tr>
  <tr>
    <td><em>The Overview: totals, documents with status, and what to do next.</em></td>
    <td><em>Comparing a lease with its renewal.</em></td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/scam-mobile.png" width="300"
       alt="A bank KYC text message on a phone: the bottom line says not to reply, click, call or pay, and the scam risk reads 100 out of 100, likely scam">
  <br><em>A KYC text message checked on a phone.</em>
</p>

## Tech stack

| Component | Purpose | License |
| --- | --- | --- |
| Next.js 16 and React 19 | Pages, API routes and server rendering | MIT |
| TypeScript and Tailwind CSS 4 | Code and styling | Apache-2.0, MIT |
| shadcn/ui on Base UI, cmdk, Sonner | Buttons, dialogs, the ⌘K menu, toasts | MIT |
| Lucide | Icons | ISC |
| Onest and Geist Mono | Fonts, served by `next/font` | OFL-1.1 |
| zod 4 | Validates every API request and AI reply | MIT |
| unpdf (pdf.js) and tesseract.js | Reads PDFs and photos in the browser | MIT, Apache-2.0 |
| Anthropic TypeScript SDK | Optional Claude model for the AI layer | Apache-2.0 |
| Sarvam AI API | Optional `sarvam-105b` model, translation, speech in and out | Hosted service terms |
| neo4j-driver | Optional community scam graph | Apache-2.0 |
| Wolfram\|Alpha LLM API | Optional check of the arithmetic | Hosted service terms |
| Vitest | Unit tests | MIT |
| Render, Namecheap, GitHub | Hosting, DNS and source | Hosted service terms |

## Quick start

You need Node.js 22 (Render builds with 22; 20 or later works) and npm. No API key is needed. If a step fails, see [the troubleshooting guide](docs/TROUBLESHOOTING.md).

```bash
git clone https://github.com/PDGamerSG/plainly.git
cd plainly
cp .env.example .env.local    # optional: keys are listed in docs/CONFIGURATION.md
npm install
npm run dev                   # http://localhost:3000
```

Open http://localhost:3000 and pick a sample document. Each optional feature (AI explanations, Indian languages, the scam graph, math checks) appears once its key is set.

### Checks

```bash
npm run lint
npm run typecheck
npm test
npm run build
```

There is no CI workflow in the repository, so run these before opening a pull request. `npm test` runs the Vitest suite in `src/lib/**/__tests__`.

### Deploy

The live site runs on Render from `render.yaml`: one Node web service on the Starter plan in Singapore that builds `main` on every push (`npm ci && npm run build`, then `npm start`) and checks health at `/api/status`. Secret values are entered in the Render dashboard. The domain is a Namecheap CNAME to the Render service. Steps are in [the deployment notes](docs/operations/deployment.md).

## Repository map

| Path | What it holds |
| --- | --- |
| `src/app` | Pages (`/`, `/app`, `/report/[id]`, `/dashboard`, `/vault`, `/compare`, `/scams`, `/guides`, `/privacy`, `/developers`, `/embed`) |
| `src/app/api` | API routes: analyze, ask, letter, compute, translate, speak, listen, scam-graph, status |
| `src/lib/analysis` | Masking, extraction of dates and money, clause rules, scam scoring, the engine and its tests |
| `src/lib/llm` | AI provider selection, the AI layer and the number guard |
| `src/lib/client` | File reading and OCR, the vault, report storage, backups |
| `src/lib` | Letters, glossary, help links, comparison, bill matching, payment plans, Sarvam, scam graph, Hindi strings |
| `src/components` | App shell, analyzer and report, overview, vault, compare, content pages and UI parts |
| `public/embed.js` | Script that adds an "Explain this" button to another site |
| `render.yaml` | Render Blueprint for the live deployment |
| `docs` | Architecture, configuration, user guide, API, design, operations, security and tests |

## Documentation

- [Architecture](docs/ARCHITECTURE.md): how the parts fit together, the request flow and the data model.
- [Configuration](docs/CONFIGURATION.md): every environment variable, its default, and what reads it.
- [User guide](docs/user-guide.md): each page of the site and what it does.
- [API](docs/api/README.md): the JSON endpoints and their limits.
- [Design](docs/DESIGN.md): colours, type, layout and the light and dark themes.
- [Deployment](docs/operations/deployment.md): Render, the domain and the health check.
- [Threat model](docs/security/threat-model.md): what personal data goes where, and the protections.
- [Test plan](docs/testing/test-plan.md): the unit tests and the browser checks.
- [Troubleshooting](docs/TROUBLESHOOTING.md): setup and deploy problems and their fixes.
- [Project plan](docs/PLAN.md) and [hackathon submission](docs/SUBMISSION.md).

## Known limits

- Plainly explains documents. It is not legal, medical, tax or financial advice.
- Masking uses patterns for common formats (names after labels, emails, phones, cards, SSN, Aadhaar, PAN, IBAN, account numbers, addresses). An unusual format can slip through, and an AI provider then receives it.
- Reports and the vault live in one browser. Clearing site data deletes them unless a backup was downloaded, and nothing syncs between devices.
- OCR quality depends on the photo. Blurry or angled photos give wrong amounts and dates.
- The rules engine reads English best. Documents in other languages get a weaker rules pass, and the AI layer does most of the work.
- Rate limits are kept in the server's memory, so they reset on every deploy and apply per instance.
- The repository has no browser tests and no CI. The end-to-end checks in the test plan were run by hand with Playwright.

## License

MIT. See [LICENSE](LICENSE) and the [third-party notices](THIRD_PARTY_NOTICES.md).
