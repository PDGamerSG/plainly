# Accuracy of the rules engine

This page reports how often the rules engine gives the right scam verdict, amount to pay and next deadline on labelled texts. It covers the rules only. The AI wording is not measured here.

**The main result:** on 100 texts that nobody working on the rules had seen, the rules warned about 22 of 30 scams, found the exact amount in 31 of 36, and called no genuine text a scam. These are the figures to quote. An earlier version did much worse on held-back texts, and that history is kept below.

## Blind test

`eval/blind.json` holds 100 new texts: 30 scams, 30 genuine messages and 40 documents. They were written and labelled for this test and kept outside the repository until it was over. The rules were scored at two points: commit `716b40d` (old) and the merge that added amounts by role and scams by story (new). Each was scored once, and no rule was changed after the new score. Today is fixed at 22 December 2026.

| Measure | Old rules | New rules | 95% range, new |
| --- | --- | --- | --- |
| Scams called "likely scam" | 9/30 | 14/30 | 30% to 64% |
| Scams given any warning | 13/30 | 22/30 | 56% to 86% |
| Genuine texts called "likely scam" | 0/70 | 0/70 | 0% to 5% |
| Genuine texts given a caution | 0/70 | 1/70 | 0% to 8% |
| Amount to pay exactly right | 21/36 | 31/36 | 71% to 94% |
| No amount shown when none is due | 32/34 | 33/34 | |
| Next deadline exactly right | 37/42 | 37/42 | 75% to 95% |
| No deadline shown when there is none | 24/28 | 24/28 | |

The writer marked 17 labels as debatable before any scoring (`"debatable": true`). Without those items the new rules warn about 21 of 28 scams and get 24 of 27 amounts right.

How to read it:

- Eight scams got no warning. A clean result is not proof that a message is safe.
- The texts are synthetic and were written with AI help, like the texts used to build the rules. A shared style may flatter the scores. Real messages written by other people would be a harder test.
- The set is now public, so it is no longer blind. The next change needs a new one.

### What changed between the two

- **Amounts by role.** Each figure is first sorted by what it is: due later, already paid, an old balance, a limit, a price change, or money coming to the reader. Only the rest can be the amount to pay.
- **Scams by story and ask.** New signs describe the shape of a scam, such as a sender who cannot call, a fee before something is released, or money to pass on. Weak signs count only in combination.
- **Word weights.** `wording-weights.ts` is a fixed table learned from the example texts in `eval/` by `eval/train-wording.mjs`. It runs on the device, gives the same result every time, and can only raise "no signs" to "be careful". When texts were scored by weights that had not seen them, it flagged 39 of 75 scams and 3 of 255 genuine texts. It matters: on batch 6, which it was not trained on, the new rules warned about 6 of 11 scams with the table and none without it.

Six smaller sets in `eval/` (`dev2`, `batch3` to `batch6`, `probes`) were used to build these rules, so their current scores show fit, not accuracy. Files ending in `-first` and `-main` hold the first score of the new and old rules on batches 3 to 6, before any tuning on that batch.

## Earlier results

This is the first set, 120 texts, half of them held back. It is what showed that the rules fitted the wording of their own examples: every development amount was right, and the held-back amounts did not move. The rules above were built in answer to that.

"Before" is commit `6b9ac6c`. "After" is the engine at commit `dd5a183`. Today is fixed at 22 December 2026.

| Measure | Dev before | Dev after | Test before | Test after |
| --- | --- | --- | --- | --- |
| Scams called "likely scam" | 0/20 | 17/20 | 3/20 | 7/20 |
| Scams given any warning | 6/20 | 20/20 | 7/20 | 9/20 |
| Genuine messages called "likely scam" | 0/20 | 0/20 | 0/20 | 0/20 |
| Documents called "likely scam" | 0/20 | 0/20 | 0/20 | 0/20 |
| Genuine messages and documents given a caution | 1/40 | 0/40 | 4/40 | 1/40 |
| Amount to pay exactly right | 6/18 | 18/18 | 5/17 | 5/17 |
| No amount shown when none is due | 21/22 | 22/22 | 21/23 | 21/23 |
| Next deadline exactly right | 18/31 | 31/31 | 15/25 | 20/25 |
| No deadline shown when there is none | 9/9 | 9/9 | 15/15 | 15/15 |

The full numbers are in `eval/baseline.json` and `eval/final.json`.

### How to read them

- **Dev** is the half used while writing the rules. Its misses were read one by one and fixed, so its "after" column shows fit, not accuracy.
- **Test** is the half that was held back. Its texts were not read. Its totals were computed twice, once before any change and once after the last one, and no rule was changed between the second look and this table. Later, the parcel rule was widened to recognise "your parcel is held" and customs fees, because a browser test showed a common message slipping through. The test totals were computed a third time after that and did not change.
- The gap between the two says that many rules match the wording of the dev texts more than the kind of text they stand for. Amounts show it most: every dev amount is right and the test score did not move.
- The samples are small. With 20 scams, 7 caught is consistent with a true rate anywhere from about 18% to 57%. For amounts, 5 of 17 is consistent with about 13% to 53%.
- A low scam score is therefore weak evidence that a message is safe. On the test half, 11 of 20 scams got no warning.

A second check points the same way. While working, 40 short bills and letters and 18 scam messages were written to try the rules on new wording. On the first run, 25 of the 40 were fully right and 11 of the 18 scams were caught. The rules were then changed to handle most of the misses, so those texts are no longer independent either. Some of them are now unit tests.

## The set

`eval/corpus.json` holds 120 texts in English, some with Hindi written in Latin letters: 40 scams, 40 genuine messages and 40 documents. Each group is split evenly between dev and test. Each text has a label for whether it is a scam, the amount payable now, the currency and the next date to act on. The labels were written without looking at the engine's output.

Limits:

- All the texts are synthetic and were written by one author. They are not a sample of what people receive, so the rates are not real-world rates.
- Links use the reserved `.example` ending. The rules that look at risky domain endings and brand names in real domains are barely exercised.
- Some labels are debatable, and the notes in the file say so. One example is a parking charge labelled with its early-payment discount.
- There are no scanned pages, photos or long contracts. Reading errors from PDFs and images are not measured.
- Other languages are not covered.

## Method

The script masks personal details, runs the rules, and takes the amount and date the report shows first. That is the largest amount marked "due", and the first high-priority date from today, or the first date of any kind if none is high priority. This is the same choice the "At a glance" panel makes.

- Amounts must match exactly, including the currency. Dates must match to the day.
- Amounts and dates are scored on genuine messages and documents only. For a scam the report leads with the warning.
- "Given any warning" counts both "likely scam" and "be careful".

No label was changed.

## Running it

Node 22.18 or later. There is nothing to build.

```bash
npm run eval                # dev half, totals
npm run eval -- --show      # dev half, with each miss
npm run eval -- --split all # both halves, totals only
npm run eval -- --set blind --split test
```

The script refuses to print test texts. Each look at the test totals while changing rules makes them less independent, so use the dev half for day-to-day work.

## Speed

Every pattern was timed on 60,000 characters of repeated input (dots, digits, spaces, letters, `$1`, `a@` and others, 74 in all). That is the longest text the server accepts. Masking and analysis together took up to about 130 ms of processor time. A 60,000-character run of the sample documents took about 390 ms. An earlier audit found that 15 KB of `a.a.a.` held the server for 11 seconds. `masking.test.ts` repeats 19 of these inputs with a loose limit.
