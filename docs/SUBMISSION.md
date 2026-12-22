# Devpost submission: Plainly

Copy each section into the matching Devpost field.

**Title:** Plainly

**Tagline:** Understand any document before you sign or pay.

**Primary domain:** Artificial Intelligence & Machine Learning
**Also relevant to:** Financial Technology, Healthcare, Cybersecurity & Digital Privacy, Social Impact

**Links:**
- Live demo: https://plainly.pallabdas.me
- Source code: https://github.com/PDGamerSG/plainly
- Video: (add link)
- Try it in 30 seconds: open https://plainly.pallabdas.me/app?sample=medical-bill, read the bottom line, then press "Start the call" in the Call script section.

---

## Inspiration

Plainly reads a bill, lease or official letter, tells you what to do first, and then lets you rehearse the phone call.

The call is the part people skip. In a US study, 73.7% of people who contacted a billing office about a suspected mistake got it corrected, but 86.1% of those who contacted no one did not think it would make a difference (JAMA Health Forum, 2024). In a 2022 KFF survey, 43% of US adults said they had received a medical or dental bill in the past five years that they thought contained an error.

People with a lawyer, an accountant or a relative who "reads this stuff" are protected. Everyone else guesses, and scams copy the look of real paperwork: US consumers reported a record $15.9 billion in fraud losses in 2025 (FTC), and about ₹22,495 crore in cyber fraud losses was reported in India the same year. We wanted to give everyone that friend.

## Who it is for

Older adults, people reading in a second language, and the family members and caseworkers who help them. Anyone who has looked at a bill or a contract and signed anyway.

## What it does

You drop in a PDF, a phone photo of a letter, a screenshot, or pasted text. A full report opens in about a second, and says what to do first.

**Then you rehearse.** Plainly plays the billing office, insurer, landlord or gym, using your own document. It pushes back once ("Shall I take your card details?"), and a checklist fills in as you raise each point. At the end you see what you missed and how to say it. For a scam message it plays the scammer, and tells you if you gave in.

**And you train your eye.** "Real or scam?" mixes scams with genuine messages and marks the exact words that gave each one away. It scores both catching scams and trusting real messages, because doubting everything means missing real bills. In a study of 712 adults, interactive practice helped people tell scam emails from real ones and written tips did not (Robb and Wendel, 2021).

**It reads and explains**

- Takes PDFs, multi-page photos and pasted text, including Hindi and other Indian scripts. Personal details are masked on your device first.
- Gives a one-line answer and a plain summary, in 12 languages and three reading levels, and reads it aloud.
- Finds every amount and deadline, including computed ones like "60 days' notice before the lease ends", and exports dates to your calendar.
- Checks the math and catches duplicate charges, with Wolfram|Alpha as a second check.
- Flags auto-renewal, arbitration, rate jumps, shut-offs, evictions and court dates, and explains jargon and insurance denial codes.

**It helps you act**

- After the real call, turns your notes into a message that confirms what was agreed.
- Prints one large-print page for the fridge: the amount, the date, three steps, and what to say.
- Asks you to say back the amount, the date and the first step, to check that we explained it well.
- Drafts ten kinds of reply: dispute, itemized bill, payment plan, appeal, cancellation, debt validation and more.
- Checks whether a US hospital bill may qualify for financial assistance, and points to free official help where you live.
- Compares a lease with its renewal, or a medical bill with the insurance statement, line by line.
- Lets you ask someone you trust before you pay.

**It watches for scams**

- Puts three ways out under a scam verdict: do not reply, decide tomorrow, or ask someone you trust. In a UK experiment with a simulated banking app, fraudulent payments fell from 22% with no warning to 4% with risk-matched warnings and buttons like these (University of Nottingham, 2023).
- Shows why a message looks like a scam, including fake tolls, task jobs and India's "digital arrest" calls.
- Checks links and phone numbers against scams other people reported, in a Neo4j graph.
- Takes a message shared straight from another app on Android, and works with no connection.

The whole interface also works in Hindi. A vault keeps every document and date in your browser, with an encrypted backup.

Every finding links to the exact sentence it came from, highlighted in the document, so you can check it yourself.

## How it differs from what exists

- **Chatbots** explain whatever you paste, and you have to trust their numbers. In Plainly a rules engine finds every date, amount and clause and links it to its sentence. The AI explains them, and any number it writes that is not in the document is replaced.
- **Scam checkers** judge one message. Plainly shows its reasons and trains you to see them yourself.
- **Bill negotiation services** act for you. Plainly gives you the letter, the script and a practice run.
- **Most tools** need your document uploaded first. Plainly masks personal details in the browser, and its rules work offline.

## Does it work?

We wrote 100 new texts for a blind test and kept them away from whoever worked on the rules. The old and the new rules were each scored once.

- **False alarms:** no genuine message or document was called a scam (0 of 70).
- **Amounts:** the exact amount to pay was right in 31 of 36, up from 21.
- **Deadlines:** the next date was right in 37 of 42, unchanged.
- **Scams:** 22 of 30 got a warning, up from 13. Eight got none.

Those eight are why the AI gives a second opinion: it can raise the scam verdict when it quotes the message, and never lower it. The set is small and synthetic, and was written with AI help. The texts, the method and the limits are in the repository.

## How we built it

- **Next.js 16, React 19, TypeScript, Tailwind CSS 4**, with shadcn/ui components on Base UI and a custom paper-and-ink design.
- **On-device reading:** unpdf (pdf.js) for PDFs and tesseract.js for photos, both in the browser.
- **On-device redaction:** pattern rules with checksum validation (Luhn for cards, Verhoeff for Aadhaar) so ordinary numbers are not masked by mistake. The server masks again as a second layer.
- **Rules engine:** deterministic extraction of dates (many formats, relative deadlines, notice periods), money, rates, document type, 29 clause rules, duplicate-charge detection and a weighted model of more than 70 scam warning signs. A small table of word weights, learned from our example texts, can add "be careful" when a message reads like known scams. Every finding carries character offsets into the masked text.
- **Instant reports:** the same engine runs in the browser, so the report opens first and the AI wording replaces it in place. A failed AI call costs nothing but the nicer wording.
- **Practice calls:** a script built from the findings decides what the other side says and which points were raised. The AI may only reword that line, and the script is used if it is slow or adds a number.
- **Offline and share sheet:** a service worker keeps the pages on the device and receives shared files there, so a shared document is read and masked before any of its text is sent.
- **AI layer (optional):** Claude through the Anthropic SDK with structured outputs, or any OpenAI-compatible provider (Groq, Cerebras, Gemini, OpenRouter, Ollama). The model rewrites the explanation for the reader and may add risks, but only if it quotes the document exactly; it cannot remove rules findings.
- **Wolfram|Alpha LLM API** verifies arithmetic. Only numbers are sent, never document text.
- **Sarvam AI** (sarvam-translate, Bulbul, Saaras) for Indian-language translation, speech and voice questions. Only masked text is sent.
- **Neo4j** stores a community scam graph: reports link to the domains and hashed phone numbers they mention, so repeat offenders and related numbers surface. Phone numbers are hashed in the browser.
- **Compare** pairs clauses between two versions with a similarity match and an LCS word diff, entirely in the browser.
- **Tests:** 373 unit tests and 40 browser tests, including accessibility checks on ten pages at desktop and phone sizes. GitHub Actions runs them on every change.

## Challenges we ran into

- **Dates are messy.** "March 14", "14/03/2027", "within thirty (30) days of the notice date" and "sixty (60) days' written notice before the end of the term" all need different handling. Ledger rows like "11/18/2026 Insurance payment" look like deadlines but are history.
- **Redaction without breaking meaning.** Masking too little leaks data; masking too much hides the amounts and dates people need. Checksums and context labels solved most false positives.
- **Our own advice.** A full test of the app found a practice scam call that praised people who gave in, and a report that said "you owe" on a page headed "This is not a bill". We fixed both and wrote tests for them.
- **Our own results.** The rules looked almost perfect on the texts we wrote them for, and much weaker on the half we had held back: 5 of 17 amounts. We rebuilt how they pick an amount and read a scam, tested them on texts nobody had tuned for, and published every number. We also changed the design: a second opinion from the AI, and "No scam signs found" where the app used to say "Looks normal".
- **Waiting.** The AI took about 15 seconds on a hospital bill. Moving the rules into the browser cut the wait for a full report to about one second.
- **Trusting AI output.** We made the rules engine the source of truth and required exact quotes for anything the model adds.

## Accomplishments that we're proud of

- The practice call. It turns a finding into something you can say out loud.
- It works without any API key or connection, and gets better when an AI is added.
- Every flag, date and amount links back to its sentence in the document.
- The file you open is read on your device, and its text is masked there before anything is sent.
- The same engine is a JSON API that a bank, insurer, hospital or legal aid group can embed.

## What we learned

Most of the value is in structure, not prose: a date with its purpose and source, an amount with its type, a risk with the clause that causes it. AI is most useful for the last step, explaining that structure to a specific person in their language.

And understanding is not the end. Many people stay quiet because they think asking will not help. Saying it once out loud, where it costs nothing, makes the real call easier to start.

## What's next for Plainly

- Score the AI layer on a fresh set of real messages, with permission from the people who received them
- Test the practice call with older adults and legal aid caseworkers
- Email-in and WhatsApp intake
- Accounts with end-to-end encrypted sync and family sharing
- Deeper region packs with state and city tenant rules
- A team workspace for legal aid caseworkers
- Pilots with a bank, insurer, utility or hospital, using the JSON API and the "Explain this" button that already work

## Built with

nextjs, react, typescript, tailwindcss, shadcn-ui, base-ui, zod, pdf.js, unpdf, tesseract.js, anthropic, claude, wolfram-alpha, sarvam-ai, neo4j, render, vitest, playwright, github-actions, sonner

## Third-party APIs, libraries and components

Anthropic API (Claude) and OpenAI-compatible model providers are optional and used only for the explanation layer. Wolfram|Alpha LLM API is used for calculation checks. Sarvam AI is used for Indian-language translation and speech. Neo4j stores the community scam graph. pdf.js (via unpdf) and Tesseract (via tesseract.js) are open-source libraries. The basic interface parts (buttons, dialogs, tabs) started as shadcn/ui components on Base UI and were restyled. The icons are Lucide, and the fonts are Onest and Geist Mono. No page template was used. The rules engine, on-device masking, practice calls, scam drill, comparison, letters and report design were made for this project. All sample documents are fictional. Versions and licences are in `THIRD_PARTY_NOTICES.md`.

---

## Current status

Live and free to use at https://plainly.pallabdas.me, with no account. Everything described above is in the deployed version.

## Gallery images, in this order

| File | Caption |
| --- | --- |
| `docs/images/practice-call.gif` | Rehearse the call before you make it. The billing office pushes back, and the checklist fills in. |
| `docs/images/report.png` | One page says what you owe, by when, and what looks wrong, with the sentence it came from. |
| `docs/images/hero.png` | Paste a message on the home page. The verdict appears as you type, and nothing is sent. |
| `docs/images/one-page.png` | One large-print page to keep on the fridge: the amount, the date, three steps, what to say. |
| `docs/images/drill.png` | Real or scam? The words that gave it away are marked. |
| `docs/images/overview.png` | Every document, deadline and total in one place, stored only in your browser. |
| `docs/images/compare.png` | A lease and its renewal: eight clauses changed, and the numbers got worse. |
| `docs/images/scam-mobile.png` | A bank KYC text checked on a phone. |

---

## Demo video (2 minutes 56 seconds)

1. **0:00** The problem: a hospital bill, and what goes wrong when nobody reads it.
2. **0:32** One bill read: the bottom line, the amount, the date and the duplicate CT scan.
3. **0:54** Personal details are masked on the device, then how the rules and the AI share the work.
4. **1:16** Every finding opens the sentence it came from, and the dispute letter is ready.
5. **1:30** The practice call: raise the double charge, hold firm when asked for a card, see what was missed. The voices are text-to-speech.
6. **1:49** Dates go to the calendar.
7. **2:07** A bank text is checked for scam signs.
8. **2:31** The same report in Hindi, read aloud.
9. **2:41** Try it yourself, with no sign-up.
