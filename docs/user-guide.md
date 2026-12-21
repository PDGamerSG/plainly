# User guide

What each page of Plainly does, in the order a new visitor meets them. Everything here works without an account and without any API key, unless it says it needs one.

## Why Plainly exists

Paperwork is where people lose money quietly. US consumers reported a record $15.9 billion in fraud losses in 2025 (FTC), and 43% of US adults said in a 2022 KFF survey that they had received a medical or dental bill they thought contained an error. On top of that come billing errors nobody checked, auto-renewals nobody noticed, late fees from deadlines buried on page three, and appeals never filed because the letter was unreadable. The people hit hardest have the least time, the least legal help, and often a different first language.

## Home (`/`)

The landing page explains what Plainly does, shows a picture of a real report, lists what the rules engine checks, and offers 13 fictional sample documents to open with one click.

## Analyze (`/app`)

- **Drop a file:** a PDF, one or more phone photos of a paper letter, or a screenshot. Photos are read with OCR in the browser. Pick the script (English with Hindi, Bengali, Tamil, Telugu, Kannada, Malayalam, Gujarati, Punjabi or Spanish). Several photos are read as one document, or as separate documents saved straight to the vault.
- **Paste text:** an email, a text message or a clause.
- **Options:** reading level (simple, standard, expert), the language of the explanation (12 languages), and whether to use the AI layer when one is configured.
- **Samples:** 13 fictional documents, from a hospital bill to a loan-app threat.

Before anything is sent, names, emails, phone, card and account numbers, SSN, Aadhaar, PAN, IBAN and street addresses are replaced with labels such as `NAME` or `ID ••42`.

## Report (`/report/<id>`)

Every document gets its own page. The sidebar lists its sections and highlights the one you are reading.

| Section | What it shows |
| --- | --- |
| Header | Bottom line, then one highlighted figure (the amount due, the next deadline, or the scam score for a likely scam) and three more |
| Your progress | After saving: mark the document open, paid, disputed or done, and keep notes |
| To do | A checklist that remembers ticks on this device |
| Flags | Each risk with the exact sentence it came from; click to highlight it in the document |
| Dates | A timeline, a calendar file with reminders, and Google Calendar links |
| Money | Every amount by kind (due, charge, credit, fee, rate, limit) |
| Scam check | A 0-100 score with the signals behind it, and the community scam graph when it is on |
| Check the math | Recomputed totals and duplicates, a payment plan calculator, and Wolfram\|Alpha checks when it is on |
| Words | Jargon from the document explained, each linked to where it appears |
| Get help | Free official help for the region, and a US hospital financial assistance check |
| Reply letter | Ten letter types, drafted from the document, editable and downloadable |
| Call script | What to say on the phone, and a log of each call |
| Ask | Questions answered from the document with quotes; spoken questions in Indian languages with Sarvam |
| Privacy | Each kind of personal detail that was masked, and how many |

The toolbar reads the summary aloud, downloads a calendar file, opens **Ask someone** (a masked summary for a family member by WhatsApp, SMS or email), shares, prints, downloads the report as Markdown, and saves it to the vault. With Sarvam on, a bar translates and reads the explanation in 10 Indian languages. Select any sentence in the document panel to get it explained.

## Overview (`/dashboard`)

Totals across every saved document: the amount asked for (paid and done documents and likely scams are left out), the next deadline, important flags and scams caught. A banner lists documents whose important date has passed. The documents table can be searched and filtered by type, with a status for each (overdue, due soon, needs action, on track, disputed, paid, done, likely scam). "To do next" lists the most urgent steps, and "Coming up" the next dates. With nothing saved, one button loads six example documents.

## Vault (`/vault`)

Saved documents and one timeline of every upcoming date. Export all dates to a calendar, back up the vault to a file (optionally locked with a passphrase), and restore it on another device.

## Compare (`/compare`)

- **Old vs new version:** paste or upload two versions of a contract. Every changed amount, rate and period is marked worse or better, with new risky terms, moved dates and a word-level diff.
- **Bill vs insurance statement:** checks each line of a hospital bill against the insurer's Explanation of Benefits and shows how much more the bill asks for.

### After the call, and on paper

- **Put it in writing** appears on each entry in the call log. It writes a short message that confirms the date, the person, the reference number and what you noted. It is built on your device from your own notes, and no AI is involved. For a US credit card error or a debt collector it also says when a written dispute is needed.
- **One-page sheet** in the toolbar prints a single large-print page: the answer, the amount, the date, three steps and one line to say on the phone. A scam shows a stop sign and no amount.
- **Did we explain it well?** under **To do** asks up to three questions about the document. A wrong answer shows the right one and the line it comes from. Nothing is scored or saved.
- **What do you want to do?** appears under a scam verdict, with three choices: do not reply or pay, decide tomorrow (a calendar reminder), or ask someone you trust.

## Practice (`/practice`)

**Real or scam?** shows eight messages, half of them genuine. Choose for each one, and Plainly marks the words that gave it away and explains why. The result counts scams caught and genuine messages trusted separately. **Remind me in 3 months** downloads a calendar entry, because the benefit of practice fades.

**Rehearse a call** plays the other side of a phone call about a sample document. To practice with your own, open it in Plainly and go to **Call script** in its report. Speak or type. The checklist fills in as you raise each point, **Give me a line** suggests what to say next, and the speaker button turns the spoken replies on or off. End the call to see what you missed. Nothing reaches a real company. With an AI model connected, your words are masked and sent to it so the reply fits what you said.

## Scams (`/scams`) and Guides (`/guides`)

Twelve scams common in the US and India with warning signs, what to do and an example to analyze. Six step-by-step guides: medical bills, debt collectors, cancelling, after paying a scammer, tax notices and leases.

## On your phone, and offline

Install Plainly from the browser menu ("Install app" or "Add to Home screen"). On Android, and in Chrome or Edge on a computer, it then appears in the share menu of other apps, so a text message, photo or PDF can be sent straight to it. The file is handled on the device. iPhones do not offer this to web apps.

After one visit the pages also open without a connection. Reports come from the built-in rules, and **Try AI again** adds the AI explanation once you are back online.

## Everywhere

- **Search:** press ⌘K (Ctrl+K) to jump to a page, a saved document, a recent report or a sample, or to change preferences.
- **Language:** EN / हि switches the whole interface to Hindi.
- **Text size:** three sizes, remembered on the device.
- **Theme:** light by default, dark from the moon button.
- **Phones:** the sidebar opens from the menu button.

## Developers (`/developers`) and embed

`/developers` documents the JSON API and the embed script. One `<script>` tag adds an "Explain this" button to a bank, hospital or legal-aid page; the text is analyzed in a Plainly frame in the reader's browser. See [the API notes](api/README.md).
