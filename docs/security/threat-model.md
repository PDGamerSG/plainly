# Threat model

Plainly handles letters that often contain names, account numbers, medical details and money. This page lists what leaves the reader's device, what protects it, and what does not.

## What goes where

| Data | Where it goes | Protection |
| --- | --- | --- |
| The original file | Nowhere. PDFs and photos are read in the browser (`src/lib/client/ingest.ts`) | Never uploaded |
| A message, photo or PDF shared from another app | The installed app, on the device. The service worker (`public/sw.js`) keeps it in a local cache until the page has read it, then deletes it | If the service worker is not running, the browser sends the request to `/share`, which does not read, store or log the body |
| What you say in a practice call | Masked in the browser, then sent to `POST /api/rehearse` only when an AI key is set | Not stored or logged; a scripted reply is used otherwise |
| Document text | Masked in the browser, then sent to `POST /api/analyze` | Masked again on the server (`src/app/api/analyze/route.ts`); not stored or logged |
| Masked text, to an AI model | Claude, Sarvam or an OpenAI-compatible endpoint, only when that key is set | The provider's own terms apply |
| Masked text, for translation and speech | Sarvam, only when the reader presses Translate or Listen | Same |
| A voice question | Sarvam speech-to-text | Under 5 MB, not stored by Plainly |
| Reports, saved documents, notes, call logs | The reader's browser (`sessionStorage`, `localStorage`) | Nothing is stored on the server |
| Backups | A file the reader downloads | Optional AES-256-GCM with a key from PBKDF2-SHA256 at 310,000 iterations (`src/lib/client/backup.ts`) |
| Scam reports | Neo4j, only when the reader reports a message | Domains and short links only; phone numbers are hashed in the browser and re-hashed with an HMAC secret on the server (`src/lib/indicators.ts`, `src/lib/scam-graph.ts:67`) |
| API keys | Server environment only | Never sent to the browser; `/api/status` reports only on or off |

## Threats and what is done

| Threat | Mitigation | Remaining risk |
| --- | --- | --- |
| Personal data reaches an AI provider | Pattern-based masking twice: names after labels, emails, phones, cards (Luhn), SSN, Aadhaar (Verhoeff), PAN, IBAN, account numbers, addresses (`src/lib/analysis/redact.ts`) | Unusual formats and names in running text can slip through |
| The text tells the model it is safe (a scammer writing instructions to the AI) | The AI can raise the scam verdict but never lower the rules' verdict (`src/lib/llm/enhance.ts`) | The AI may be talked out of raising it |
| The model invents a date or amount | The number guard replaces any AI field that mentions a number not in the document or the rules findings (`src/lib/llm/numbers.ts`); invented flags need a word-for-word quote | Wording can still be wrong without numbers |
| Someone floods the paid APIs | Per-IP limits on every route (`src/lib/server/rate-limit.ts`), using `cf-connecting-ip` or the last `x-forwarded-for` hop | Limits are in memory and per instance |
| Someone poisons the scam graph | The server computes the verdict from the text itself and refuses messages that look safe; indicators must match strict formats (`src/lib/scam-graph.ts`) | A real scam text sent many times from many IPs still counts many times |
| Someone learns a phone number from the graph | Phone keys are SHA-256 in the browser, then HMAC-SHA256 with a server secret | Anyone with the secret and a guessed number can confirm it |
| A shared summary leaks details | "Ask someone" and Share send only the masked summary | The reader chooses the recipient |
| A partner site reads the analysis | `embed.js` posts text into a Plainly frame and only listens to that frame | The partner page already has the text it sends |

## Out of scope

There are no accounts, no payments and no server-side storage of documents, so there is nothing to sign in to and no database of documents to leak. Plainly does not check whether a document or its sender is genuine beyond the scam signals.
