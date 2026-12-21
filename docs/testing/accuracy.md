# Accuracy of the rules engine

This page reports how often the rules engine gives the right scam verdict, amount to pay and next deadline on a labelled set of 120 texts. It covers the rules only. The AI wording is not measured here.

**The main result:** the rules now fit the half of the set they were developed on, and carry over only partly to the half that was held back. On held-back texts the engine still misses most scams (7 of 20 caught) and most amounts (5 of 17 right). The held-back figures are the ones to quote.

## Results

"Before" is commit `6b9ac6c`. "After" is the engine at commit `dd5a183`, and the current version gives the same totals. Today is fixed at 22 December 2026.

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
```

The script refuses to print test texts. Each look at the test totals while changing rules makes them less independent, so use the dev half for day-to-day work. The next round of changes needs a fresh held-back set, ideally of real messages written by other people.

## Speed

Every pattern was timed on 60,000 characters of repeated input (dots, digits, spaces, letters, `$1`, `a@` and others, 74 in all). That is the longest text the server accepts. Masking and analysis together took up to about 130 ms of processor time. A 60,000-character run of the sample documents took about 390 ms. An earlier audit found that 15 KB of `a.a.a.` held the server for 11 seconds. `masking.test.ts` repeats 19 of these inputs with a loose limit.
