# Plainly

**Team Plainly**

- Pallab Das
- Sriram X Gen-Z IITian
- Hydra Of Malice

Live link: [plainly.pallabdas.me](https://plainly.pallabdas.me/)

**Understand the bill, then rehearse the phone call before you make it.**

Plainly reads a bill, lease, official letter or suspicious message and says what to do first, what you owe, by when, and what looks wrong. Then it plays the billing office, using your own document, so you can practice what to say. It is built for people who get paperwork they cannot easily read: older adults, people reading in a second language, and the relatives and caseworkers who help them. It was made for the Dev Winter of Creativity hackathon.

<p align="center">
  <img src="docs/images/practice-call.gif" width="760"
       alt="A practice call with a hospital billing office. The user says the CT scan is on the bill twice, the representative asks for card details anyway, the user holds firm, and a checklist beside the call ticks off each point">
  <br><em>A practice call built from a hospital bill. The billing office pushes back once, and the checklist fills in as you talk.</em>
</p>

**Try it in 30 seconds:** open the [sample hospital bill](https://plainly.pallabdas.me/app?sample=medical-bill). The report opens at once and says "Don't pay yet", because the same CT scan is listed twice. Then [rehearse the call](https://plainly.pallabdas.me/practice?tab=call). No account is needed.

<p align="center">
  <img src="docs/images/hero.png" width="760"
       alt="Plainly's landing page: the headline 'Read the fine print. Plainly.' next to a box where a toll text message has been pasted and marked 'Likely a scam, 100 out of 100', with the reasons listed">
</p>

## Why it exists

- US consumers reported a record $15.9 billion in fraud losses in 2025 ([FTC](https://www.ftc.gov/news-events/news/press-releases/2026/03/ftc-testifies-joint-economic-committee-agencys-efforts-combat-fraud)). In India, about ₹22,495 crore in cyber fraud losses was reported the same year, across 24.02 lakh complaints (reply in the Rajya Sabha, February 2026, as reported by the press).
- In a [2022 KFF survey](https://www.kff.org/private-insurance/could-consumer-assistance-be-helpful-to-people-facing-medical-debt/), 43% of US adults said they had received a medical or dental bill in the past five years that they thought contained an error.
- Speaking up works. In a US study, 73.7% of people who contacted a billing office about a suspected mistake had it corrected, and 86.1% of those who contacted no one did not think it would make a difference ([USC Schaeffer, JAMA Health Forum, 2024](https://schaeffer.usc.edu/research/disparate-patient-advocacy-when-facing-unaffordable-and-problematic-medical-bills/)).
- Warnings alone do little. In a UK experiment with 8,958 adults and a simulated banking app, 22% made a fraudulent payment with no warning. With warnings matched to the risk, plus buttons to cancel, wait or call the bank, 4% did ([University of Nottingham, 2023](https://www.nottingham.ac.uk/cedex/documents/papers/cedex-discussion-paper-2023-08.pdf)).

So explaining a document is only half the job. The other half is helping someone act on it: write the letter, note the date, and make the call.

## How it differs

| Common tools | Plainly |
| --- | --- |
| A chatbot explains whatever you paste, and you trust its numbers | A rules engine finds dates, amounts and clauses and links each one to its sentence. The AI only explains, and any number it writes that is not in the document is replaced. |
| A scam checker gives a verdict on one message | The verdict comes with its reasons, and a drill lets you practice telling scams from real messages |
| A bill service negotiates for you | You get the letter, the phone script and a practice call against your own bill |
| Upload first, read the privacy policy later | Personal details are masked in the browser, and the rules work with no connection at all |

This repository holds the whole web app: the Next.js pages and API routes, a rules engine that reads documents without any AI key, an optional AI layer (Claude, Sarvam or any OpenAI-compatible model), Sarvam translation and voice for Indian languages, an optional Neo4j scam graph, the unit tests, and the Render deployment file.

## Features

| Feature | What it does |
| --- | --- |
| One report per document | Opens `/report/<id>` with a bottom line, the amount due, the next deadline, important flags with the exact sentence each came from, a scam score, a to-do checklist, a money breakdown and a deadline timeline. |
| Rehearses the call | Plays the billing office, insurer, landlord or gym from your own document, pushes back once, and ticks off what you remembered to say. For a scam message it plays the scammer, and warns you if you give in. |
| Acts for you | Drafts ten kinds of reply letter (itemized bill, dispute, payment plan, appeal, debt validation and more), writes a phone script with a call log, works out a payment plan, and checks US hospital financial assistance against the 2026 poverty guidelines. |
| Offers a way out | Under a scam verdict, puts three choices before any detail: do not reply or pay, decide tomorrow, or ask someone you trust. |
| Reads any document | Takes a PDF, phone photos of a paper letter (OCR in the browser, with eight Indian scripts) or pasted text. Names, account, card, phone and ID numbers are masked on the device before anything is sent. |

<details>
<summary>11 more features</summary>

| Feature | What it does |
| --- | --- |
| Opens at once | The rules run in the browser, so a full report shows in about a second. The AI wording swaps in when it arrives. If it fails, the report stays and offers another try. |
| Puts it in writing | After the real call, turns your notes into a dated message that confirms what was agreed, and says when US law needs a letter and not only a call. |
| One page for the fridge | Prints the amount, the date, three steps and one line to say, in large type, for the reader or for someone they help. |
| Checks its own explanation | Asks the reader to say back the amount, the date and the first step, and shows the exact line when something was unclear. |
| Trains your eye | "Real or scam?" mixes eight scam and genuine messages, marks what gave each one away, and scores both catching scams and trusting real messages. |
| Answers questions | Answers questions about the document with quotes from it, explains any sentence you select, and explains 57 jargon terms and 25 insurance denial codes when it finds them. |
| Keeps track | Saves documents in the browser with a status (open, paid, disputed, done), notes, an encrypted backup and one calendar of every deadline. The Overview page totals what is owed and lists overdue and upcoming dates. |
| Compares | Shows what changed between two versions of a contract, and checks a hospital bill against the insurer's statement line by line. |
| Spots scams | Scores more than 70 warning signs. The AI may raise the verdict by one step if it can quote the message, and can never lower it. Describes 12 common scams in the US and India with examples, and points to official reporting services in four regions. |
| Lives on your phone | Installs as an app. On Android, and in Chrome or Edge on a computer, share a message, photo or PDF straight to it from any app. Reports also work with no connection. |
| Speaks your language | Explains in 12 languages at three reading levels, reads aloud, takes spoken questions in Indian languages, and switches the whole interface to Hindi. |

</details>

## How it works

The browser reads the document, masks it and builds the report with the rules engine. When an AI key is set, the server then adds a plainer explanation. The report stays in the browser.

```mermaid
flowchart TB
  visitor["Visitor<br/>browser"]
  subgraph browser["In the browser"]
    direction LR
    ingest["Read the file<br/>unpdf, tesseract.js"] --> mask["Mask personal data<br/>src/lib/analysis/redact.ts"]
    mask --> local["Rules engine<br/>src/lib/analysis"]
    store[("Reports and vault<br/>sessionStorage, localStorage")]
  end
  subgraph app["Next.js app on Render"]
    direction LR
    api["API routes<br/>src/app/api"] --> rules["Same rules engine<br/>src/lib/analysis"]
    api --> enhance["AI layer<br/>src/lib/llm"]
  end
  ai["AI model<br/>Claude, Sarvam or OpenAI-compatible"]
  sarvam["Sarvam AI<br/>translation and speech"]
  neo[("Neo4j<br/>community scam graph")]

  visitor --> ingest
  local --> store
  mask --> api
  api --> store
  enhance -.-> ai
  api -.-> sarvam
  api -.-> neo
```

The visitor's file is read and masked in the browser, and the rules engine builds the report there, so it opens straight away. The masked text then goes to `POST /api/analyze`. The server masks it again, runs the same rules, and, when a model key is set, lets the AI layer rewrite the explanation and add findings it can quote from the document. That version replaces the wording on the open page. The report is kept in `sessionStorage`, or in `localStorage` once saved. Dashed arrows are optional services that switch on with an environment variable. With none set, or with no connection, the app runs on the rules engine alone. [The architecture notes](docs/ARCHITECTURE.md) have the component diagram, the request flow and the data model.

## Screenshots

Taken by `scripts/screenshots.mjs` from a production build with no API keys, in headless Chromium at 1440 × 900. The phone shot is 390 × 844.

<p align="center">
  <img src="docs/images/report.png" width="860"
       alt="A report for a hospital bill: the sidebar lists the report's sections, the main column shows the bottom line 'Don't pay yet. Ask for an itemized bill and question the duplicate charge first.', $3,768.00 due, a January 14, 2027 deadline and 3 of 4 flags important, and the document on the right highlights the duplicate CT scan">
  <br><em>A report: bottom line, amount due, deadline, flags, and the source document with the duplicate CT scan highlighted.</em>
</p>

<table>
  <tr>
    <td width="50%"><img src="docs/images/overview.png"
         alt="The Overview page with six example documents: $7,800.17 and ₹3,121.20 asked for, the next deadline December 31, 2026, a documents table with status labels and a to-do list"></td>
    <td width="50%"><img src="docs/images/compare.png"
         alt="Comparing a 2027 lease with its 2028 renewal: 8 clauses changed and 1 new, with rent, late fee, notice period and rent increase all marked worse"></td>
  </tr>
  <tr>
    <td><em>The Overview: totals, documents with status, and what to do next.</em></td>
    <td><em>Comparing a lease with its renewal.</em></td>
  </tr>
</table>

<p align="center">
  <img src="docs/images/one-page.png" width="760" alt="A large-print page: do not pay yet, 3,768 dollars, January 14, three steps and a sentence to say on the phone">
  <br><em>One page for the fridge, for the reader or for someone they help.</em>
</p>

<p align="center">
  <img src="docs/images/drill.png" width="860"
       alt="The Real or scam drill: a bank text with 'blocked today', the web link and 'call officer Mr Sharma' highlighted, and an explanation of why it is a scam">
  <br><em>The drill marks what gave each message away.</em>
</p>

<p align="center">
  <img src="docs/images/scam-mobile.png" width="300"
       alt="A bank KYC text message on a phone: the bottom line says not to reply, click, call or pay, and the scam risk reads 100 out of 100, likely scam">
  <br><em>A KYC text message checked on a phone.</em>
</p>

## Does it work?

The rules were scored on 100 new texts: 30 scams, 30 genuine messages and 40 documents. They were written for this test, and whoever worked on the rules did not see them. The old and the new rules were each scored once, with no changes after. These are the rules alone, with no AI:

| Measure | Old rules | New rules |
| --- | --- | --- |
| Genuine messages and documents wrongly called scams | 0 of 70 | 0 of 70 |
| Scams given a warning | 13 of 30 | 22 of 30 |
| Amount to pay exactly right | 21 of 36 | 31 of 36 |
| Next deadline exactly right | 37 of 42 | 37 of 42 |

Eight of the 30 scams still got no warning. That is why the AI gives a second opinion, why the app says "No scam signs found" and not "safe", and why every finding shows its source. All the texts are synthetic, and [the accuracy page](docs/testing/accuracy.md) lists the other limits. Run it with `npm run eval -- --set blind --split test`.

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
| Vitest, Playwright, axe-core | Unit, browser and accessibility tests | MIT, Apache-2.0, MPL-2.0 |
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
npm run test:e2e              # needs the build; first time: npx playwright install chromium
```

GitHub Actions runs all of these on every pull request (`.github/workflows/ci.yml`). `npm test` runs the Vitest suite in `src/lib/**/__tests__`, and `npm run test:e2e` runs the browser tests in `e2e`.

### Deploy

The live site runs on Render from `render.yaml`: one Node web service on the Starter plan in Singapore that builds `main` on every push (`npm ci && npm run build`, then `npm start`) and checks health at `/api/status`. Secret values are entered in the Render dashboard. The domain is a Namecheap CNAME to the Render service. Steps are in [the deployment notes](docs/operations/deployment.md).

## Repository map

| Path | What it holds |
| --- | --- |
| `src/app` | Pages (`/`, `/app`, `/report/[id]`, `/dashboard`, `/vault`, `/compare`, `/scams`, `/practice`, `/guides`, `/privacy`, `/developers`, `/embed`) |
| `src/app/api` | API routes: analyze, ask, rehearse, letter, compute, translate, speak, listen, scam-graph, status |
| `src/lib/analysis` | Masking, extraction of dates and money, clause rules, scam scoring, the engine and its tests |
| `src/lib/llm` | AI provider selection, the AI layer and the number guard |
| `src/lib/client` | File reading and OCR, the vault, report storage, backups |
| `src/lib/rehearse.ts`, `src/lib/drill.ts` | The practice call and the scam drill |
| `src/lib` | Letters, glossary, help links, comparison, bill matching, payment plans, Sarvam, scam graph, Hindi strings |
| `src/components` | App shell, analyzer and report, overview, vault, compare, content pages and UI parts |
| `public/sw.js` | Service worker: receives shared files on the device and keeps the pages working offline |
| `eval`, `e2e` | The labelled accuracy set and its script, and the browser tests |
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
- [Accuracy](docs/testing/accuracy.md): how often the rules are right, on texts they were not written for.
- [Troubleshooting](docs/TROUBLESHOOTING.md): setup and deploy problems and their fixes.
- [Project plan](docs/PLAN.md) and [hackathon submission](docs/SUBMISSION.md).

## Known limits

- Plainly explains documents. It is not legal, medical, tax or financial advice.
- Masking uses patterns for common formats (names after labels, emails, phones, cards, SSN, Aadhaar, PAN, IBAN, account numbers, addresses). An unusual format can slip through, and an AI provider then receives it.
- Reports and the vault live in one browser. Clearing site data deletes them unless a backup was downloaded, and nothing syncs between devices.
- OCR quality depends on the photo. Blurry or angled photos give wrong amounts and dates.
- The rules engine reads English best. Documents in other languages get a weaker rules pass, and the AI layer does most of the work.
- Rate limits are kept in the server's memory, so they reset on every deploy and apply per instance.
- The rules miss many scams that use new wording. "No scam signs found" does not mean a message is safe.
- Sharing to the app from other apps works on Android and in desktop Chrome and Edge once it is installed. iPhones do not support it, so paste or upload there.
- Offline use covers reports, practice, the vault and the guides after one visit. Photos need a connection the first time, to download the text recognition files.
- The practice call follows a script with a set of points to raise. It is practice for speaking up, not a prediction of what a real company will say.

## License

MIT. See [LICENSE](LICENSE) and the [third-party notices](THIRD_PARTY_NOTICES.md).
