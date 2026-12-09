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
    expect(ind.map((i) => i.key)).toEqual(["domain:bit.ly/x", "email:securetrust-verify.xyz"]);
    expect((await extractIndicators("go to https://bit.ly now")).length).toBe(0);
  });

  it("normalises phone numbers to the last ten digits", () => {
    expect(phoneDigits("+91 98765 43210")).toBe(phoneDigits("098765-43210"));
  });
});

// Runs only against a real database: NEO4J_TEST_URI=bolt://localhost:7688 NEO4J_TEST_PASSWORD=...
const uri = process.env.NEO4J_TEST_URI;
describe.skipIf(!uri)("scam graph (Neo4j)", () => {
  const setup = async () => {
    process.env.NEO4J_URI = uri;
    process.env.NEO4J_USERNAME = "neo4j";
    process.env.NEO4J_PASSWORD = process.env.NEO4J_TEST_PASSWORD;
    return import("@/lib/scam-graph");
  };
  const scam = (domain: string) =>
    `Dear customer, your account will be BLOCKED today. Verify now at http://${domain}/login and share the OTP. Call [PHONE] immediately. Pay a fee via gift card.`;

  it("links reports that share an indicator and derives everything from the text", async () => {
    const { recordReport, lookup, totals, storedKey } = await setup();
    const domain = `test-${Date.now()}.example`;
    const p1 = { key: `phone:${"a".repeat(32)}`, display: "••••1111" };
    const p2 = { key: `phone:${"b".repeat(32)}`, display: "••••2222" };
    expect((await recordReport({ text: scam(domain), phones: [p1] })).ok).toBe(true);
    expect((await recordReport({ text: scam(domain), phones: [p2] })).ok).toBe(true);
    const [m] = await lookup([`domain:${domain}`]);
    expect(m.reports).toBe(2);
    expect(m.display).toBe(domain);
    expect(m.related.map((r) => r.display).sort()).toEqual(["••••1111", "••••2222"]);
    const [byPhone] = await lookup([p1.key]);
    expect(byPhone.key).toBe(p1.key);
    expect(storedKey(p1.key)).not.toBe(p1.key);
    expect((await totals()).reports).toBeGreaterThanOrEqual(2);
  }, 30_000);

  it("refuses reports the engine does not consider suspicious, or that do not match the text", async () => {
    const { recordReport, ReportSchema } = await setup();
    const safe = "Your electricity bill for November is $84.20, due January 5, 2027. Pay at https://example-power.com/bill.";
    expect((await recordReport({ text: safe, phones: [] })).ok).toBe(false);
    const tooManyPhones = { text: scam("x-test.example"), phones: [1, 2].map((n) => ({ key: `phone:${String(n).repeat(32)}`, display: "••••0000" })) };
    expect((await recordReport(tooManyPhones)).ok).toBe(false);
    expect(ReportSchema.safeParse({ text: scam("y.example"), phones: [{ key: `phone:${"c".repeat(32)}`, display: "sbi.co.in" }] }).success).toBe(false);
  }, 30_000);
});
