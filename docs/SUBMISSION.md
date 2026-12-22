# Devpost submission: Plainly

Copy each section into the matching Devpost field.

**Title:** Plainly

**Tagline:** Understand the bill, then rehearse the phone call before you make it.

**Primary domain:** Artificial Intelligence & Machine Learning
**Also relevant to:** Financial Technology, Healthcare, Cybersecurity & Digital Privacy, Social Impact

**Links:**
- Live demo: https://plainly.pallabdas.me
- Source code: https://github.com/PDGamerSG/plainly
- Video: (add link)

---

## Inspiration

You open a hospital bill and the same CT scan is on it twice. Would you call?

Most people who call do well: in a US study, 73.7% of those who contacted a billing office about a suspected mistake got it corrected. But 86.1% of those who contacted no one did not think it would make a difference (JAMA Health Forum, 2024).

Plenty of tools explain a document. The hard part comes after, when you have to say something to a stranger who wants your card number. So we built the step that was missing: a place to practice that call.

**Try it in 30 seconds, no account:** open https://plainly.pallabdas.me/app?sample=medical-bill, read the bottom line, then press "Start the call" in the Call script section.

## What it does

**1. It reads the document.** Drop in a PDF, a phone photo or pasted text: a bill, a lease, an official letter, a suspicious message. In about a second you see what to do first, what you owe, by when, and what looks wrong. Every finding opens the exact sentence it came from.

**2. You rehearse the call.** Plainly plays the billing office, insurer, landlord or gym, using your own document. It pushes back ("Shall I take your card details?"), and a checklist fills in as you raise each point. At the end you see what you missed and how to say it.

**3. You act.** The reply letter is drafted, the dates go to your calendar, and your notes from the real call become a message that confirms what was agreed. One large-print page goes on the fridge.

**When the message is a scam,** the report says why and offers three ways out: do not reply, decide tomorrow, or ask someone you trust. In a UK experiment with a simulated banking app, fraudulent payments fell from 22% to 4% with risk-matched warnings and buttons like these (University of Nottingham, 2023). You can rehearse that call too: Plainly plays the scammer and tells you if you gave in. And "Real or scam?" is a short drill that marks the exact words that gave each message away.

## Who it is for

Older adults, people reading in a second language, and the relatives and caseworkers who help them. That is why it explains in 12 languages at three reading levels, reads aloud, has a full Hindi interface and large text, and works on a phone with no connection.

## How it is different

- **Chatbots** explain what you paste, and you have to trust their numbers. In Plainly, rules find each date and amount and link it to its sentence. The AI explains them, and any number it writes that is not in the document is replaced.
- **Bill negotiators** act for you. Plainly gets you ready to do it yourself, free.
- **Most tools** need your document uploaded first. Plainly reads the file and masks personal details on your device.

## Does it work?

We wrote 100 new texts, kept them away from whoever worked on the rules, and scored the rules once, with the AI turned off.

- **False alarms:** no genuine message or document was called a scam (0 of 70).
- **Amounts:** the exact amount to pay was right in 31 of 36.
- **Deadlines:** the next date was right in 37 of 42.
- **Scams:** 22 of 30 got a warning. Eight got none.

Those eight are why the AI gives a second opinion: it can raise a scam verdict when it quotes the message, and never lower it. We have not scored the AI yet. The set is small and synthetic, and was written with AI help. The texts, the method and the limits are in the repository.

## How we built it

- **App:** Next.js 16, React 19, TypeScript and Tailwind CSS 4, hosted on Render.
- **On the device:** pdf.js reads PDFs, Tesseract reads photos, and names, card and ID numbers are masked before any text is sent.
- **Rules engine:** finds dates, amounts, risky clauses, duplicate charges and scam signs. It runs in the browser, so the report opens first and needs no AI key.
- **AI layer:** Claude rewrites the explanation for the reader. It may add a risk only if it quotes the document exactly, and it cannot remove one.
- **Practice calls:** a script built from the findings decides what the other side says and which points were raised. The AI only rewords that line.
- **Partner services:** Wolfram|Alpha checks the arithmetic, Sarvam AI handles Indian-language translation and speech, and a Neo4j graph links scam reports that share a website or phone number.
- **Tests:** 373 unit tests and 40 browser tests, with accessibility checks, run on every change.

## Challenges we ran into

- **Our own results.** The rules looked almost perfect on the texts we wrote them for and got only 5 of 17 amounts right on the texts we had held back. We rebuilt how they pick an amount and read a scam, then ran the blind test above.
- **Our own advice.** Testing found a practice scam call that praised people who gave in. We fixed it and wrote a test for it.
- **Waiting.** The AI took about 15 seconds on a hospital bill. Moving the rules into the browser cut the wait for a report to about one second.

## Accomplishments that we're proud of

- The practice call. It turns a finding into something you can say out loud.
- Every flag, date and amount can be checked against its sentence.
- It still works with no AI key and no connection.

## What we learned

Understanding is not the end. Many people stay quiet because they think asking will not help. Saying it once, where it costs nothing, makes the real call easier to start.

## What's next for Plainly

- Test the practice call with older adults and legal aid caseworkers
- Score the AI layer on real messages, with permission from the people who received them
- Take documents by email and WhatsApp
- Pilot with a hospital, bank or legal aid group, using the JSON API and "Explain this" button that already work

## Current status

Live and free at https://plainly.pallabdas.me, with no account. Everything described above is in the deployed version.

## Built with

nextjs, react, typescript, tailwindcss, shadcn-ui, base-ui, zod, pdf.js, unpdf, tesseract.js, anthropic, claude, wolfram-alpha, sarvam-ai, neo4j, render, vitest, playwright, github-actions, sonner

## Third-party APIs, libraries and components

Anthropic API (Claude) and OpenAI-compatible model providers are optional and used only for the explanation layer. Wolfram|Alpha LLM API is used for calculation checks. Sarvam AI is used for Indian-language translation and speech. Neo4j stores the community scam graph. pdf.js (via unpdf) and Tesseract (via tesseract.js) are open-source libraries. The basic interface parts (buttons, dialogs, tabs) started as shadcn/ui components on Base UI and were restyled. The icons are Lucide, and the fonts are Onest and Geist Mono. No page template was used. The rules engine, on-device masking, practice calls, scam drill, comparison, letters and report design were made for this project. All sample documents are fictional. Versions and licences are in `THIRD_PARTY_NOTICES.md`.

---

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
