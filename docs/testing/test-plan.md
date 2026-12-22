# Test plan

## Unit tests

`npm test` runs Vitest on `src/lib/analysis/__tests__/` and `src/lib/__tests__/` (30 files, 320 tests). They need no keys or network; the Sarvam and provider tests stub `fetch`, and the Neo4j test is skipped unless `NEO4J_TEST_URI` and `NEO4J_TEST_PASSWORD` are set.

| Area | Files |
| --- | --- |
| Masking, extraction, clause rules, scam scoring, the engine on every sample | `engine.test.ts`, `extras.test.ts`, `table-due.test.ts` |
| AI layer safety: the number guard and provider choice | `numbers.test.ts`, `provider.test.ts` |
| Sarvam calls and automatic translation | `sarvam.test.ts`, `autotranslate.test.ts` |
| Compare, bill vs statement, denial codes | `compare.test.ts`, `billmatch.test.ts`, `denial.test.ts` |
| Letters, call script, payment plans, readability, guides, scam library | `call-script.test.ts`, `payplan.test.ts`, `readability.test.ts`, `guide.test.ts`, `scam-library.test.ts` |
| Backup encryption, rate limits, scam graph | `backup.test.ts`, `rate-limit.test.ts`, `scam-graph.test.ts` |
| Amounts, deadlines, masking and scam judgement, with timing limits on hostile input | `amounts-dates.test.ts`, `masking.test.ts`, `scam-judgement.test.ts` |
| AI safeguards: every field checked, and the one-step scam second opinion | `guard-numbers.test.ts`, `second-opinion.test.ts` |
| Amounts by role and scams by story | `roles.test.ts` |
| Written confirmation, one-page sheet, understanding check | `act-after-call.test.ts` |
| Typed amounts, and samples that stay current | `read-number.test.ts`, `samples.test.ts` |
| Practice call and drill | `rehearse.test.ts`, `drill.test.ts` |
| Vault, highlights, starter questions, trusted domains | `vault.test.ts`, `report-helpers.test.ts`, `trusted-domains.test.ts` |
| Overview status and the Markdown export | `doc-progress.test.ts`, `report-markdown.test.ts` |

Run the other checks with `npm run lint`, `npm run typecheck` and `npm run build`.

GitHub Actions runs them all, with the browser tests below, on every pull request (`.github/workflows/ci.yml`). How often the rules are right is measured separately in [accuracy](accuracy.md).

## Browser tests

`npm run test:e2e` runs Playwright against a production build (`npm run build` first). The tests answer `/api/analyze` themselves, so they need no key.

| File | What it checks |
| --- | --- |
| `e2e/report.spec.ts` | A report opens before a slow AI answers and takes its wording in place; a failed AI call can be retried; card, phone and email are masked in what is sent; a report survives a reload |
| `e2e/fixes.spec.ts` | The letter keeps the name on the device and masks the note; a quote on a phone has a way back; typed amounts are read; the largest text size fits 320, 375 and 1024 px windows |
| `e2e/practice.spec.ts` | The landing page check makes no API call; a full drill round; a practice call; giving a scammer a code raises a warning |
| `e2e/offline.spec.ts` | A document is explained with the network off; shared text and a shared file open without reaching the server |
| `e2e/layout.spec.ts` | Ten pages at desktop and phone size: no sideways scroll, no script errors, no serious axe findings (WCAG 2 A and AA) in the light theme |

## Checks by hand

These flows were run against the live site on 10 December 2026 with Playwright in headless Chromium (1440 × 900 and 390 × 844):

- Every one of the 13 samples opens a report with all 12 sections, with no console errors.
- Paste text, upload a PDF, and upload a photo read with OCR each open a report with the right amount due.
- Report toolbar: read aloud, calendar file, Markdown download, share to the clipboard, print, Ask someone, save.
- Report sections: checklist ticks survive a reload, a flag highlights its sentence, sidebar section links scroll to the section, the payment plan recalculates, the assistance check gives a result, a letter is drafted, the call log survives a reload, a question is answered, a selected sentence is explained, Indian-language translation shows Devanagari text.
- Vault: save, open and go back, export every date, back up with a passphrase, restore the encrypted backup.
- Overview: totals, search, a row opens its report; marking a document paid removes it from the total.
- ⌘K search, theme and text size survive a reload, the Hindi interface, the scam library example, guides, both compare modes, the embed page and `embed.js`, the phone drawer, and every link on the landing page.

The API routes were also called directly with and without keys: each returns the documented result or its documented `501`, `503` or `400`.
