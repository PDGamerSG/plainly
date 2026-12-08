import type { Metadata } from "next";
import { ProsePage } from "@/components/site/prose-page";

export const metadata: Metadata = { title: "API for teams" };

const req = `curl -X POST https://YOUR-DEPLOYMENT/api/analyze \\
  -H "content-type: application/json" \\
  -d '{
    "text": "Amount due: $842.17. If you do not agree, you must respond within 30 days...",
    "language": "es",
    "readingLevel": "simple",
    "useAi": true
  }'`;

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
        <pre><code>{req}</code></pre>
        <pre><code>{res}</code></pre>
      </section>
      <section>
        <h2>Other endpoints</h2>
        <ul>
          <li><code>POST /api/ask</code>: <code>{"{ text, question, language }"}</code> returns an answer grounded in the document with verified quotes.</li>
          <li><code>POST /api/letter</code>: <code>{"{ kind, analysis, yourName?, notes? }"}</code> drafts a reply letter. Kinds: <code>itemized_bill</code>, <code>dispute_charge</code>, <code>payment_plan</code>, <code>appeal</code>, <code>cancel</code>, <code>debt_validation</code>, <code>clarify_terms</code>, <code>report_scam</code>.</li>
          <li><code>POST /api/compute</code>: <code>{"{ query }"}</code> verifies arithmetic through Wolfram|Alpha.</li>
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
