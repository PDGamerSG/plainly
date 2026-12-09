# Test plan

## Unit tests

`npm test` runs Vitest on `src/lib/analysis/__tests__/` (20 files). They need no keys or network; the Sarvam and provider tests stub `fetch`, and the Neo4j test is skipped unless `NEO4J_TEST_URI` and `NEO4J_TEST_PASSWORD` are set.

| Area | Files |
| --- | --- |
| Masking, extraction, clause rules, scam scoring, the engine on every sample | `engine.test.ts`, `extras.test.ts`, `table-due.test.ts` |
| AI layer safety: the number guard and provider choice | `numbers.test.ts`, `provider.test.ts` |
| Sarvam calls and automatic translation | `sarvam.test.ts`, `autotranslate.test.ts` |
| Compare, bill vs statement, denial codes | `compare.test.ts`, `billmatch.test.ts`, `denial.test.ts` |
| Letters, call script, payment plans, readability, guides, scam library | `call-script.test.ts`, `payplan.test.ts`, `readability.test.ts`, `guide.test.ts`, `scam-library.test.ts` |
| Backup encryption, rate limits, scam graph | `backup.test.ts`, `rate-limit.test.ts`, `scam-graph.test.ts` |
| Overview status and the Markdown export | `doc-progress.test.ts`, `report-markdown.test.ts` |

Run the other checks with `npm run lint`, `npm run typecheck` and `npm run build`.

## Browser checks

There are no browser tests in the repository. Before a release, these flows were run against the live site with Playwright in headless Chromium (1440 × 900 and 390 × 844):

- Every one of the 13 samples opens a report with all 12 sections, with no console errors.
- Paste text, upload a PDF, and upload a photo read with OCR each open a report with the right amount due.
- Report toolbar: read aloud, calendar file, Markdown download, share to the clipboard, print, Ask someone, save.
- Report sections: checklist ticks survive a reload, a flag highlights its sentence, sidebar section links scroll to the section, the payment plan recalculates, the assistance check gives a result, a letter is drafted, the call log survives a reload, a question is answered, a selected sentence is explained, Indian-language translation shows Devanagari text.
- Vault: save, open and go back, export every date, back up with a passphrase, restore the encrypted backup.
- Overview: totals, search, a row opens its report; marking a document paid removes it from the total.
- ⌘K search, theme and text size survive a reload, the Hindi interface, the scam library example, guides, both compare modes, the embed page and `embed.js`, the phone drawer, and every link on the landing page.

The API routes were also called directly with and without keys: each returns the documented result or its documented `501`, `503` or `400`.
