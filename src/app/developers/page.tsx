import type { Metadata } from "next";
import Script from "next/script";
import { ProsePage } from "@/components/site/prose-page";

export const metadata: Metadata = { title: "API for teams" };

const req = `curl -X POST https://plainly.pallabdas.me/api/analyze \\
  -H "content-type: application/json" \\
  -d '{
    "text": "Amount due: $842.17. If you do not agree, you must respond within 30 days...",
    "language": "es",
    "readingLevel": "simple",
    "useAi": true
  }'`;

const embed = `<script src="https://plainly.pallabdas.me/embed.js" defer></script>

<div id="statement">...the letter or bill shown to your customer...</div>
<button data-plainly data-plainly-target="#statement">Explain this</button>

<!-- or from code -->
<script>Plainly.open({ text: statementText, language: "es", readingLevel: "simple" })</script>`;

const demoLetter = `Notice date: December 1, 2026. We reviewed your 2025 return and found a difference in reported income.
Additional tax: $612.00. Penalty: $153.00. Interest: $77.17. Total amount due: $842.17.
If you agree, pay by January 15, 2027. If you do not agree, you must respond within 30 days of the notice date.
If you do not respond or pay, we may begin collection action, including wage garnishment.`;

const res = `{
  "analysis": {
    "docType": "tax_government",
    "title": "...",
    "bottomLine": "...",
    "summary": "...",
    "facts": [{ "label": "Amount due", "value": "$842.17" }],
    "deadlines": [{ "date": "2026-12-31", "label": "Respond by", "severity": "high",
                    "evidence": { "quote": "...", "start": 812, "end": 905 } }],
    "money": [...], "risks": [...], "actions": [...], "questions": [...],
    "scam": { "score": 0, "verdict": "likely_safe", "signals": [] },
    "sources": ["rules", "ai"]
  },
  "text": "the masked text the offsets refer to"
}`;

export default function DevelopersPage() {
  return (
    <ProsePage
      title="Plainly for teams"
      intro="Banks, insurers, hospitals, utilities and legal aid groups send people documents they struggle to read. The same engine that powers the app is available as a JSON API you can call from your own product."
    >
      <section>
        <h2>Analyze a document</h2>
        <p>
          <code>POST /api/analyze</code> takes plain text and returns structured findings. Every deadline, amount and risk includes
          the exact quote and character offsets it came from, so you can highlight it in your own UI.
        </p>
        <pre tabIndex={0}><code>{req}</code></pre>
        <pre tabIndex={0}><code>{res}</code></pre>
      </section>
      <section>
        <h2>Add an &ldquo;Explain this&rdquo; button</h2>
        <p>
          One script tag puts Plainly on any page: a statement portal, a patient bill, a tenant notice. The reader gets the full
          analysis in an overlay, and personal details are masked in their browser before anything is analyzed.
        </p>
        <pre tabIndex={0}><code>{embed}</code></pre>
        <div className="not-prose rounded-xl border border-border bg-card p-4">
          <p id="plainly-demo-letter" className="font-mono text-xs leading-relaxed whitespace-pre-line text-muted-foreground">
            {demoLetter}
          </p>
          <button
            type="button"
            data-plainly
            data-plainly-target="#plainly-demo-letter"
            className="mt-3 rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground"
          >
            Explain this notice
          </button>
        </div>
        <Script src="/embed.js" strategy="afterInteractive" />
      </section>
      <section>
        <h2>Other endpoints</h2>
        <ul>
          <li><code>POST /api/ask</code>: <code>{"{ text, question, language }"}</code> returns an answer grounded in the document with verified quotes.</li>
          <li><code>POST /api/letter</code>: <code>{"{ kind, analysis, yourName?, notes? }"}</code> drafts a reply letter. Kinds: <code>itemized_bill</code>, <code>dispute_charge</code>, <code>payment_plan</code>, <code>appeal</code>, <code>cancel</code>, <code>debt_validation</code>, <code>clarify_terms</code>, <code>report_scam</code>.</li>
          <li><code>POST /api/compute</code>: <code>{"{ query }"}</code> verifies arithmetic through Wolfram|Alpha.</li>
          <li><code>POST /api/translate</code>: <code>{"{ text, target }"}</code> translates into an Indian language (Sarvam). <code>target</code> is a code such as <code>hi-IN</code> or <code>ta-IN</code>.</li>
          <li><code>POST /api/speak</code>: <code>{"{ text, language }"}</code> returns base64 WAV clips (Sarvam Bulbul).</li>
          <li><code>POST /api/listen</code>: multipart <code>audio</code> returns <code>{"{ transcript, language }"}</code> (Sarvam Saaras).</li>
          <li><code>POST /api/scam-graph/lookup</code>: <code>{"{ keys }"}</code> returns how often each domain or phone fingerprint was reported, and what was reported with it (Neo4j).</li>
          <li><code>POST /api/scam-graph/report</code>: <code>{"{ indicators, signals, verdict, score, docType }"}</code> records a scam report.</li>
          <li><code>GET /api/status</code>: which model provider and integrations are active.</li>
        </ul>
      </section>
      <section>
        <h2>Deploy your own</h2>
        <p>
          Plainly is open source and runs on any Node host. With no keys it uses the built-in rules engine. Add an Anthropic key,
          any OpenAI-compatible endpoint (Groq, Cerebras, Gemini, OpenRouter, a local Ollama), and a Wolfram|Alpha AppID to turn on
          the rest. See <code>.env.example</code> in the repository.
        </p>
        <p>Mask personal data before calling the API; the server masks again, but your own pipeline should not depend on that.</p>
      </section>
    </ProsePage>
  );
}
