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

---

## Inspiration

Most people have signed a lease, paid a hospital bill or answered an official letter without fully understanding it. The cost shows up later: a charge billed twice, a contract that renewed itself, a late fee from a date buried on page three, an appeal window that closed. And scams copy the look of real paperwork. US consumers reported a record $15.9 billion in fraud losses in 2025, according to the FTC; Indians lost around ₹20,000 crore to cyber fraud the same year; and 43% of US adults say they have received a medical or dental bill they believed was wrong (KFF).

People with lawyers, accountants or a relative who "reads this stuff" are protected. Everyone else guesses. We wanted to give everyone that friend.

## What it does

You drop in a PDF, a phone photo of a letter, a screenshot, or pasted text. Plainly:

- masks personal details on your device before anything is analyzed;
- writes a one-line bottom line and a plain summary, in 12 languages and three reading levels;
- lists every deadline, including computed ones like "within 30 days of the notice date" or "60 days' notice before the lease ends", and exports them to your calendar with reminders;
- lists every amount and recalculates the math (line items vs. amount due, savings if a duplicate charge is removed, interest, rent increases), with Wolfram|Alpha verification;
- flags risky terms such as auto-renewal, binding arbitration, collections threats, rate jumps, early termination fees and out-of-network charges, and catches duplicate charges;
- scores scam risk from pressure tactics, threats, gift card or crypto requests, OTP requests and lookalike links;
- answers your questions using only the document, with quotes;
- drafts the reply: dispute, itemized bill request, payment plan, appeal, cancellation, debt validation, or a scam report;
- compares two versions of a document (a lease and its renewal, last year's policy and this year's) and shows every changed number, marked worse or better;
- explains the jargon it finds and points you to free official help for your country;
- reads the result in 10 Indian languages, reads it aloud, and takes spoken questions (Sarvam AI);
- checks links, sender domains and phone numbers against scams other people reported, in a Neo4j graph, and lets you report one to warn others;
- plans payments for what you owe and drafts the payment-plan request;
- flags the notices with the worst outcomes if ignored: shut-offs, evictions, repossessions and court summons;
- reads multi-page letters from several photos, including Hindi and other Indian scripts;
- adds an "Explain this" button to any partner website with one script tag;
- lets you ask someone you trust before paying, by WhatsApp, text or email;
- checks whether a US hospital bill may qualify for financial assistance, and drafts the application;
- catches the most reported text scams: fake tolls, task jobs, bank fraud alerts, wrong-number openers and India's digital arrest calls;
- works fully in Hindi, from the menus to the explanation, glossary and help text (with Sarvam AI);
- explains any sentence you select, using only the document;
- checks a medical bill against the insurance statement and shows how much more it asks for;
- explains insurance claim codes such as CO-45 and flags charges the provider should absorb;
- detects illegal loan-app recovery threats in India and points to RBI Sachet;
- includes a library of 12 common scams in the US and India and six step-by-step guides, each linked to the right tool;
- keeps a vault with one timeline of every upcoming date across your documents, with an encrypted backup you can restore on another device.

Every analysis opens as its own report page with every section visible: at-a-glance tiles (amount due, deadline countdown, flags, scam score), a readability score, a deadline timeline, a money breakdown, a to-do checklist, a phone call script and a call log. Every finding links to the exact sentence it came from, highlighted in the document, so you can check it yourself.

## How we built it

- **Next.js 16, React 19, TypeScript, Tailwind CSS 4**, with shadcn/ui components on Base UI and a custom paper-and-ink design.
- **On-device reading:** unpdf (pdf.js) for PDFs and tesseract.js for photos, both in the browser.
- **On-device redaction:** pattern rules with checksum validation (Luhn for cards, Verhoeff for Aadhaar) so ordinary numbers are not masked by mistake. The server masks again as a second layer.
- **Rules engine:** deterministic extraction of dates (many formats, relative deadlines, notice periods), money, rates, document type, 27 clause rules, duplicate-charge detection and a weighted scam model. Every finding carries character offsets into the masked text.
- **AI layer (optional):** Claude through the Anthropic SDK with structured outputs, or any OpenAI-compatible provider (Groq, Cerebras, Gemini, OpenRouter, Ollama). The model rewrites the explanation for the reader and may add risks, but only if it quotes the document exactly; it cannot remove rules findings.
- **Wolfram|Alpha LLM API** verifies arithmetic. Only numbers are sent, never document text.
- **Sarvam AI** (sarvam-translate, Bulbul, Saaras) for Indian-language translation, speech and voice questions. Only masked text is sent.
- **Neo4j** stores a community scam graph: reports link to the domains and hashed phone numbers they mention, so repeat offenders and related numbers surface. Phone numbers are hashed in the browser.
- **Compare** pairs clauses between two versions with a similarity match and an LCS word diff, entirely in the browser.
- **Vitest** unit tests cover redaction, extraction, every sample document, math checks, letters and calendar output.

## Challenges we ran into

- **Dates are messy.** "March 14", "14/03/2027", "within thirty (30) days of the notice date" and "sixty (60) days' written notice before the end of the term" all need different handling. Ledger rows like "11/18/2026 Insurance payment" look like deadlines but are history.
- **Redaction without breaking meaning.** Masking too little leaks data; masking too much hides the amounts and dates people need. Checksums and context labels solved most false positives.
- **Trusting AI output.** We made the rules engine the source of truth and required exact quotes for anything the model adds.

## Accomplishments that we're proud of

- It works fully without any API key, and gets better when one is added.
- Every claim is traceable to a sentence in the document.
- Personal data never leaves the device unmasked.
- The same engine is a JSON API that a bank, insurer, hospital or legal aid group can embed.

## What we learned

Most of the value is in structure, not prose: a date with its purpose and source, an amount with its type, a risk with the clause that causes it. AI is most useful for the last step, explaining that structure to a specific person in their language.

## What's next for Plainly

- Email-in and WhatsApp intake, and a mobile app with camera capture
- Accounts with end-to-end encrypted sync and family sharing
- Deeper region packs with state and city tenant rules
- A team workspace for legal aid caseworkers
- A public API and embeddable widget for banks, insurers, utilities and hospitals

## Built with

nextjs, react, typescript, tailwindcss, shadcn-ui, base-ui, zod, pdf.js, unpdf, tesseract.js, anthropic, claude, wolfram-alpha, sarvam-ai, neo4j, render, vitest, sonner

## Third-party APIs and libraries

Anthropic API (Claude) and OpenAI-compatible model providers are optional and used only for the explanation layer. Wolfram|Alpha LLM API is used for calculation checks. Sarvam AI is used for Indian-language translation and speech. Neo4j stores the community scam graph. pdf.js (via unpdf) and Tesseract (via tesseract.js) are open-source libraries. All sample documents are fictional.

---

## Demo video script (about 2.5 minutes)

1. **0:00** Landing page. "This is a hospital bill. Do you know what's wrong with it?"
2. **0:10** Click *Try a sample medical bill*. Show the processing steps, point out masking on the device.
3. **0:25** Bottom line: "Don't pay yet." Flags tab: duplicate CT scan; click the quote and show the highlight in the document.
4. **0:45** Check the math: the items add up, and removing the duplicate saves $2,310.
5. **1:00** Reply letter: generate the dispute letter, copy it.
6. **1:10** Dates tab: export to calendar.
7. **1:20** New document: the suspicious email sample. Scam score, signals, "Do not reply, click, call or pay."
8. **1:35** Lease sample: auto-renewal, arbitration, last day to give notice computed from the term end.
9. **1:50** Compare: lease vs. renewal, "8 clauses changed, all worse for you".
10. **2:05** Bank KYC text: scam score 100, "reported by other people", report it. Switch to Hindi and press Listen.
11. **2:20** Vault timeline. Close on the privacy promise and the API for teams.
