import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "@/lib/analysis";
import { getSample } from "@/lib/samples";
import { reportToMarkdown } from "@/lib/report-markdown";

describe("reportToMarkdown", () => {
  const r = redact(getSample("medical-bill")!.text);
  const a = analyzeWithRules(r.text, { redactionCount: r.redactions.length });
  const md = reportToMarkdown(a, { fileName: "Hospital bill (sample)", generatedOn: "10 Dec 2026" });

  it("leads with the title and the bottom line", () => {
    expect(md.startsWith(`# ${a.title}\n`)).toBe(true);
    expect(md).toContain(`> **Bottom line:** ${a.bottomLine}`);
    expect(md).toContain("Hospital bill (sample)");
  });

  it("lists money as a table and actions as a checklist", () => {
    expect(md).toContain("| What | Kind | Amount |");
    expect(md).toMatch(/\| .* \| Amount due \| \$3,768\.00 \|/);
    expect(md).toMatch(/^- \[ \] /m);
  });

  it("quotes the sentence each flag came from and escapes table pipes", () => {
    expect(md).toContain("## Flags");
    expect(md).toMatch(/^> “.+”$/m);
    const piped = reportToMarkdown({ ...a, money: [{ ...a.money[0], label: "a | b" }] });
    expect(piped).toContain("a \\| b");
  });
});
