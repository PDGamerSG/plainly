import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose-page";

export const metadata: Metadata = { title: "How your data is handled" };

export default function PrivacyPage() {
  return (
    <ProsePage
      title="How your data is handled"
      intro="People bring Plainly their most sensitive paperwork: medical bills, tax letters, bank messages. The design starts from that."
    >
      <section>
        <h2>On your device first</h2>
        <ul>
          <li>PDFs are read with pdf.js and photos are read with Tesseract OCR, both running in your browser. The file itself is never uploaded.</li>
          <li>Before any text leaves your device, Plainly masks names after greetings and labels, email addresses (the domain is kept, because it helps spot phishing), phone numbers, card numbers (checked with the Luhn algorithm), Social Security numbers, Aadhaar numbers (checked with the Verhoeff algorithm), PAN, IBAN, account and reference numbers, and street addresses.</li>
          <li>The server masks the text a second time, in case a client skipped the first pass.</li>
        </ul>
      </section>
      <section>
        <h2>On the server</h2>
        <ul>
          <li>Plainly stores nothing. There are no accounts and no database.</li>
          <li>If an AI model is connected, the masked text is sent to that provider to write the explanation. Rules findings, dates and amounts are computed by Plainly itself.</li>
          <li>Wolfram|Alpha, when connected, receives only arithmetic such as <code>3768 - 2310</code>, never document text.</li>
          <li>Sarvam AI, when connected, receives the masked summary you choose to translate or hear, and any voice question you record.</li>
          <li>
            Community scam reports are sent only when you press &ldquo;Report to warn others&rdquo;. They contain the link and sender domains, the
            warning signs found, and phone numbers as one-way fingerprints with the last four digits. Looking up a message sends the same
            fingerprints and domains. Comparing two versions runs entirely in your browser.
          </li>
        </ul>
      </section>
      <section>
        <h2>The vault</h2>
        <p>Saved documents live in your browser&apos;s local storage. Clearing site data removes them. They are not synced anywhere.</p>
      </section>
      <section>
        <h2>Limits</h2>
        <p>Automatic masking catches common formats but is not perfect. Look at the masked document panel before you rely on it for something very sensitive. Plainly explains documents; it is not legal, medical or financial advice.</p>
      </section>
    </ProsePage>
  );
}
