import { describe, expect, it } from "vitest";
import { redact } from "..";
import { getSample } from "@/lib/samples";
import { extractIndicators, phoneDigits } from "@/lib/indicators";

describe("scam indicators", () => {
  it("pulls link domains and hashes phone numbers", async () => {
    const r = redact(getSample("kyc-sms")!.text);
    const ind = await extractIndicators(r.text, r.redactions);
    expect(ind.find((i) => i.kind === "domain")!.display).toBe("sbi-kyc-update.in-verify.co");
    const phone = ind.find((i) => i.kind === "phone")!;
    expect(phone.display).toBe("••••3210");
    expect(phone.key).toMatch(/^phone:[0-9a-f]{32}$/);
    expect(JSON.stringify(ind)).not.toContain("98765");
  });

  it("keeps sender domains from masked emails and skips common providers", async () => {
    const ind = await extractIndicators("From: [email]@securetrust-verify.xyz and [email]@gmail.com, see http://bit.ly/x");
    expect(ind.map((i) => i.key)).toEqual(["domain:bit.ly", "email:securetrust-verify.xyz"]);
  });

  it("normalises phone numbers to the last ten digits", () => {
    expect(phoneDigits("+91 98765 43210")).toBe(phoneDigits("098765-43210"));
  });
});

// Runs only against a real database: NEO4J_TEST_URI=bolt://localhost:7688 NEO4J_TEST_PASSWORD=...
const uri = process.env.NEO4J_TEST_URI;
describe.skipIf(!uri)("scam graph (Neo4j)", () => {
  it("links reports that share an indicator", async () => {
    process.env.NEO4J_URI = uri;
    process.env.NEO4J_USERNAME = "neo4j";
    process.env.NEO4J_PASSWORD = process.env.NEO4J_TEST_PASSWORD;
    const { recordReport, lookup, totals } = await import("@/lib/scam-graph");
    const domain = { kind: "domain" as const, key: `domain:test-${Date.now()}.example`, display: "test.example" };
    const p1 = { kind: "phone" as const, key: `phone:${"a".repeat(32)}`, display: "••••1111" };
    const p2 = { kind: "phone" as const, key: `phone:${"b".repeat(32)}`, display: "••••2222" };
    const base = { signals: ["urgency", "credentials"], verdict: "likely_scam" as const, score: 90, docType: "message" };
    await recordReport({ ...base, indicators: [domain, p1] });
    await recordReport({ ...base, indicators: [domain, p2] });
    const [m] = await lookup([domain.key]);
    expect(m.reports).toBe(2);
    expect(m.related.map((r) => r.display).sort()).toEqual(["••••1111", "••••2222"]);
    expect(typeof m.lastSeen).toBe("string");
    expect((await totals()).reports).toBeGreaterThanOrEqual(2);
  }, 30_000);
});
