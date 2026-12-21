# API

Plainly's pages call these JSON routes, and other apps can call them too. All are `POST` with a JSON body unless noted, live under `https://plainly.pallabdas.me/api/`, and are defined in `src/app/api/`. Bodies are validated with zod; a bad body returns `400` with `{ "error": "..." }`.

Mask personal data before you send text. The server masks it again (`src/lib/analysis/redact.ts`), but text sent to `/api/ask` and `/api/letter` is what an AI model will see.

## Limits

Each route keeps a per-IP count in memory (`src/lib/server/rate-limit.ts`). Over the limit it returns `429`. The counts reset when the server restarts.

| Route | Requests per IP |
| --- | --- |
| `/api/analyze` | 30 per 10 minutes |
| `/api/ask` | 40 per 10 minutes |
| `/api/rehearse` | 60 per 10 minutes |
| `/api/letter` | 20 per 10 minutes |
| `/api/compute` | 40 per 10 minutes |
| `/api/translate` | 30 per 10 minutes |
| `/api/speak`, `/api/listen` | 20 per 10 minutes each |
| `/api/scam-graph/lookup` | 60 per 10 minutes |
| `/api/scam-graph/report` | 10 per hour |

## Routes

### `POST /api/analyze`

Explains a document. Works without any key (rules engine only).

| Field | Type | Default |
| --- | --- | --- |
| `text` | string, 20 to 60,000 characters | required |
| `language` | language code (`en`, `es`, `hi`, `zh`, `ar`, `fr`, `pt`, `bn`, `ta`, `vi`, `tl`, `ko`) | `en` |
| `readingLevel` | `simple`, `standard` or `expert` | `standard` |
| `useAi` | boolean | `true` |
| `redactionCount` | number of items the caller already masked | `0` |
| `today` | `YYYY-MM-DD`, used for "within 30 days" dates | server date |

Returns `{ analysis, text, warning? }`. `analysis` follows `AnalysisSchema` in `src/lib/analysis/types.ts`: `docType`, `title`, `bottomLine`, `summary`, `facts`, `money`, `deadlines`, `risks`, `scam`, `actions`, `questions`, `sources`, `model`, `stats`. `text` is the masked text that the quotes and offsets refer to. `warning` appears when the AI layer failed and the rules result was returned instead.

```bash
curl -X POST https://plainly.pallabdas.me/api/analyze \
  -H "content-type: application/json" \
  -d '{"text":"Amount due: $842.17. You must respond within 30 days of the notice date.","language":"es","readingLevel":"simple"}'
```

### `POST /api/ask`

Answers a question from the document. `{ text, question, history?, language?, findings? }`, where `findings` is up to 12 strings describing flags already found. Returns `{ answer, quotes, inDocument, source }`; `source` is `ai` or `rules`. Only quotes that appear in the text word for word are returned.

### `POST /api/rehearse`

Rewords one line of a practice call so it answers what the caller said. `{ role, org?, scripted, history, said, language? }`, where `scripted` is the line the script chose and `history` is up to 24 `{ who: "them" | "you", text }` turns. Returns `{ reply, source }`. `source` is `script` when there is no AI key, the model failed, or its reply held a number that was not in the conversation.

### `POST /api/letter`

Drafts a reply. `{ kind, analysis, yourName?, notes?, language? }`, where `kind` is one of `itemized_bill`, `dispute_charge`, `payment_plan`, `appeal`, `debt_validation`, `financial_assistance`, `cancel`, `clarify_terms`, `report_scam`, `credit_dispute`. Returns `{ subject, body, source }`; without an AI key, `source` is `template`.

### `POST /api/compute`

`{ query }` (up to 300 characters) to the Wolfram|Alpha LLM API. Returns `{ result, raw }`, or `501` when `WOLFRAM_APP_ID` is not set.

### `POST /api/translate`

`{ text, target, source? }`, where `target` and `source` are Sarvam codes such as `hi-IN` or `ta-IN`. Returns `{ text, provider: "sarvam" }`, or `503` without `SARVAM_API_KEY`.

### `POST /api/speak`

`{ text, language }`, up to 6,000 characters, `language` a Sarvam code. Returns `{ audios, format: "wav" }` with base64 audio, or `503` without Sarvam.

### `POST /api/listen`

Multipart form with an `audio` file under 5 MB. Returns the transcript and detected language, or `503` without Sarvam.

### `POST /api/scam-graph/lookup` and `POST /api/scam-graph/report`

`lookup` takes `{ keys }`: domain keys such as `domain:example.com` or browser-hashed phone keys `phone:<32 hex>`. It returns how often each was reported and what was reported with it. `report` takes `{ text, phones }`: the masked message and up to six browser-hashed phone fingerprints. The server works out the verdict, score, signals and domains from the text itself, so a caller cannot report a safe message as a scam (`src/lib/scam-graph.ts`, `recordReport`). Both return `503` without Neo4j.

### `GET /api/status`

Which optional features are configured, without any value: `{ ai, wolfram, sarvam, scamGraph }`. Render uses it as the health check.

## Embed

```html
<script src="https://plainly.pallabdas.me/embed.js" defer></script>
<button data-plainly data-plainly-target="#letter">Explain this letter</button>
```

Or from code: `Plainly.open({ text, language: "es", readingLevel: "simple" })`. The script opens `/embed` in an overlay and posts the text to that frame only (`public/embed.js`).
