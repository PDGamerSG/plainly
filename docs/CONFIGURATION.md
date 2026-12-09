# Configuration

Plainly runs with no environment variables at all: the rules engine needs no keys. Each variable below switches on one more feature. Locally, copy `.env.example` to `.env.local`. On Render, secrets are entered in the dashboard (they are marked `sync: false` in `render.yaml`).

Never put a real key in `.env.example`, a commit or an issue. Every key is read only on the server; none reaches the browser.

## AI layer

| Variable | Default | What it does | Read in |
| --- | --- | --- | --- |
| `LLM_PROVIDER` | `auto` | `auto`, `anthropic`, `openai-compatible`, `sarvam`, or `none`/`rules` to turn the AI layer off. `auto` picks the first configured: Claude, then OpenAI-compatible, then Sarvam | `src/lib/llm/provider.ts:25` |
| `ANTHROPIC_API_KEY` | unset | Turns on Claude through the Anthropic SDK | `src/lib/llm/provider.ts` |
| `ANTHROPIC_MODEL` | `claude-opus-5-5` | Claude model id | `src/lib/llm/provider.ts` |
| `ANTHROPIC_EFFORT` | `low` | `low`, `medium` or `high`. Lower is faster and cheaper | `src/lib/llm/provider.ts` |
| `PLAINLY_ANTHROPIC_BASE_URL` | unset | Sends Claude calls through a proxy | `src/lib/llm/provider.ts` |
| `OPENAI_COMPAT_BASE_URL` | unset | Any OpenAI-compatible Chat Completions endpoint (Groq, Cerebras, Gemini, OpenRouter, Ollama) | `src/lib/llm/provider.ts` |
| `OPENAI_COMPAT_API_KEY` | unset | Key for that endpoint, if it needs one | `src/lib/llm/provider.ts:72` |
| `OPENAI_COMPAT_MODEL` | unset | Model name for that endpoint. Needed together with the base URL | `src/lib/llm/provider.ts` |

## Sarvam AI

| Variable | Default | What it does | Read in |
| --- | --- | --- | --- |
| `SARVAM_API_KEY` | unset | Turns on translation into Indian languages, read-aloud, voice questions, Hindi explanations, and, when no other model key is set, the AI layer | `src/lib/sarvam.ts`, `src/lib/llm/provider.ts` |
| `SARVAM_BASE_URL` | `https://api.sarvam.ai` | API base URL | `src/lib/sarvam.ts:7` |
| `SARVAM_CHAT_MODEL` | `sarvam-105b` | Chat model for the AI layer | `src/lib/llm/provider.ts:85` |
| `SARVAM_MAX_TOKENS` | `4000` | Output cap for chat replies | `src/lib/llm/provider.ts:88` |
| `SARVAM_TRANSLATE_MODEL` | `sarvam-translate:v1` | Translation model | `src/lib/sarvam.ts` |
| `SARVAM_TTS_MODEL` | `bulbul:v3` | Text-to-speech model | `src/lib/sarvam.ts` |
| `SARVAM_TTS_SPEAKER` | model default | Voice name | `src/lib/sarvam.ts:96` |
| `SARVAM_STT_MODEL` | `saaras:v3` | Speech-to-text model | `src/lib/sarvam.ts` |

## Community scam graph (Neo4j)

| Variable | Default | What it does | Read in |
| --- | --- | --- | --- |
| `NEO4J_URI` | unset | Neo4j connection URI (Aura Free works). With the password, turns on scam reports and lookups | `src/lib/scam-graph.ts` |
| `NEO4J_USERNAME` | `neo4j` | Database user | `src/lib/scam-graph.ts` |
| `NEO4J_PASSWORD` | unset | Database password | `src/lib/scam-graph.ts` |
| `NEO4J_DATABASE` | home database | Database name. Leave unset on Aura: the user's home database is used (newer instances name it after the instance ID) | `src/lib/scam-graph.ts` |
| `SCAM_GRAPH_SECRET` | derived from `NEO4J_PASSWORD` | HMAC secret for phone fingerprints. Changing it orphans earlier reports. `render.yaml` generates one | `src/lib/scam-graph.ts:67` |

## Other

| Variable | Default | What it does | Read in |
| --- | --- | --- | --- |
| `WOLFRAM_APP_ID` | unset | Wolfram\|Alpha LLM API AppID for "Check the math" | `src/app/api/compute/route.ts` |
| `NEXT_PUBLIC_SITE_URL` | `https://plainly.pallabdas.me` | Base URL for metadata, the sitemap and robots.txt | `src/app/layout.tsx:12`, `src/app/sitemap.ts`, `src/app/robots.ts` |
| `NEO4J_TEST_URI`, `NEO4J_TEST_PASSWORD` | unset | Run the Neo4j integration test against a real database; skipped when unset | `src/lib/analysis/__tests__/scam-graph.test.ts` |

## Checking what is on

`GET /api/status` returns which features are configured without revealing any value:

```json
{ "ai": { "provider": "sarvam", "model": "sarvam-105b" }, "wolfram": false, "sarvam": true, "scamGraph": false }
```
