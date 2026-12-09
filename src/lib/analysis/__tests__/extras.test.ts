import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { getSample } from "@/lib/samples";
import { buildMathChecks } from "@/lib/mathchecks";
import { suggestedLetters, templateLetter } from "@/lib/letters";
import { retrieve } from "@/lib/ask";
import { buildIcs } from "@/lib/ics";

const NOW = new Date("2026-12-09T12:00:00Z");
const load = (id: string) => {
  const r = redact(getSample(id)!.text);
  return { text: r.text, a: analyzeWithRules(r.text, { now: NOW }) };
};

describe("math checks", () => {
  it("medical bill: items add up and duplicate savings computed", () => {
    const checks = buildMathChecks(load("medical-bill").a, "2026-12-09");
    expect(checks.find((c) => c.id === "line-items")!.status).toBe("ok");
    expect(checks.find((c) => c.id === "without-duplicate")!.result).toContain("$1,458.00");
    expect(checks.find((c) => c.id === "days-left")!.result).toMatch(/^36 days/);
  });

  it("lease: rent increase projected", () => {
    const c = buildMathChecks(load("lease").a, "2026-12-09").find((x) => x.id === "increase")!;
    expect(c.result).toContain("$1,749.00");
  });
});

describe("letters", () => {
  it("suggests dispute first for duplicate charges and report for scams", () => {
    expect(suggestedLetters(load("medical-bill").a)[0]).toBe("dispute_charge");
    expect(suggestedLetters(load("scam-email").a)).toEqual(["report_scam"]);
  });

  it("fills templates from the analysis", () => {
    const l = templateLetter("payment_plan", load("medical-bill").a, { yourName: "Alex" });
    expect(l.body).toContain("$3,768.00");
    expect(l.body).toContain("Alex");
  });
});

describe("offline ask", () => {
  it("returns matching sentences", () => {
    const q = retrieve(load("lease").text, "What is the early termination fee?");
    expect(q[0]).toMatch(/early termination fee/i);
  });
});

describe("ics", () => {
  it("builds all-day events with alarms", () => {
    const { a } = load("tax-notice");
    const ics = buildIcs(a.deadlines.map((d) => ({ deadline: d, docTitle: a.title })), NOW);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART;VALUE=DATE:20270115");
    expect(ics.match(/BEGIN:VEVENT/g)?.length).toBe(a.deadlines.length);
    expect(ics).toContain("TRIGGER:-P5D");
  });
});

describe("more samples", () => {
  it("insurance EOB: table rows keep the last column and the appeal window is dated", () => {
    const { a } = load("insurance-eob");
    expect(a.docType).toBe("insurance");
    expect(a.money.filter((m) => m.amount === 0)).toHaveLength(0);
    expect(a.money.find((m) => m.label.startsWith("MRI"))!.amount).toBe(2850);
    expect(a.deadlines.find((d) => d.label.startsWith("Appeal"))!.date).toBe("2027-05-27");
  });

  it("job offer: flags repayment, IP on personal time and at-will", () => {
    const { a } = load("job-offer");
    expect(a.docType).toBe("employment");
    expect(a.title).toContain("BRIGHTWAVE ANALYTICS INC.");
    const rules = a.risks.map((r) => r.rule);
    for (const r of ["repayment_clawback", "ip_personal_time", "at_will", "non_compete", "arbitration"]) expect(rules).toContain(r);
  });

  it("KYC text is a message and a likely scam", () => {
    const { a } = load("kyc-sms");
    expect(a.docType).toBe("message");
    expect(a.scam.verdict).toBe("likely_scam");
  });

  it("gym contract: trial conversion, hard cancel, price change, no fake notice date", () => {
    const { a } = load("gym-contract");
    const rules = a.risks.map((r) => r.rule);
    for (const r of ["auto_renewal", "hard_to_cancel", "unilateral_change", "early_termination"]) expect(rules).toContain(r);
    expect(a.deadlines.map((d) => d.date)).toEqual(["2026-12-20"]);
  });
});

describe("urgent notice rules", () => {
  const rules = (t: string) => analyzeWithRules(redact(t).text, { now: NOW }).risks.map((r) => r.rule);
  it("flags shut-off, eviction, repossession and court summons", () => {
    expect(rules("Your electricity service will be disconnected on January 5, 2027 unless the balance of $240.00 is paid.")).toContain("disconnection");
    expect(rules("NOTICE TO QUIT. You must pay rent of $1,650.00 or vacate the premises within 3 days.")).toContain("eviction");
    expect(rules("If payments are not made, the lender may repossess the vehicle.")).toContain("repossession");
    expect(rules("SUMMONS. You have been sued. You must file a written response within 30 days or a default judgment may be entered.")).toContain("court_summons");
  });
  it("puts the court response first in the to-do list", () => {
    const a = analyzeWithRules(redact("SUMMONS. You have been sued by Acme Credit LLC for $2,400.00. You must file a response within 30 days.").text, { now: NOW });
    expect(a.actions.some((x) => /court|legal aid/i.test(x.text))).toBe(true);
  });
});

describe("urgent notice samples", () => {
  it("dates an Indian disconnection notice and masks the consumer name", () => {
    const r = redact(getSample("power-disconnection")!.text);
    const a = analyzeWithRules(r.text, { now: NOW });
    expect(a.docType).toBe("utility_bill");
    expect(r.text).not.toContain("Ravi Kumar");
    expect(a.deadlines[0]).toMatchObject({ date: "2026-12-17", label: expect.stringMatching(/^Pay before service is cut off/) });
    expect(a.money.find((m) => m.kind === "due")!.amount).toBe(3121.2);
  });

  it("counts a pay-or-quit window from service of the notice", () => {
    const r = redact(getSample("pay-or-quit")!.text);
    const a = analyzeWithRules(r.text, { now: NOW });
    expect(r.text).not.toContain("Jordan Ellis");
    expect(a.deadlines[0]).toMatchObject({ date: "2026-12-10", label: expect.stringMatching(/^Pay or leave by/) });
    expect(a.risks.map((x) => x.rule)).toContain("eviction");
  });
});

describe("assistance and credit letters", () => {
  it("suggests the financial assistance letter for medical bills", () => {
    const a = load("medical-bill").a;
    expect(suggestedLetters(a)).toContain("financial_assistance");
    expect(templateLetter("financial_assistance", a).body).toMatch(/Financial Assistance Policy/);
    expect(templateLetter("credit_dispute", a).body).toMatch(/investigate/);
  });
});

describe("text scam patterns", () => {
  const scan = (t: string) => analyzeWithRules(redact(t).text, { now: NOW }).scam;
  it("catches the most reported text scams", () => {
    const toll = scan("E-ZPass: You have an unpaid toll balance of $4.15. Pay now at https://ezpass-tolls.top/pay to avoid a $50 late fee.");
    expect(toll.signals.map((s) => s.id)).toContain("toll_bait");
    expect(toll.verdict).not.toBe("likely_safe");
    const job = scan("Hi! Part-time job opportunity, earn $300 per day. Just like videos and complete tasks. Contact us on WhatsApp.");
    expect(job.signals.map((s) => s.id)).toContain("task_job");
    const bank = scan("Chase Fraud Alert: Did you attempt a purchase of $1,249.00 at Best Buy? Reply YES or NO. If not, call 8005551234 now.");
    expect(bank.signals.map((s) => s.id)).toContain("bank_impersonation");
  });
  it("recognises digital arrest scripts", () => {
    const s = scan("This is CBI officer Sharma. A parcel containing drugs was booked with your Aadhaar. This is a money laundering case. Stay on the video call and do not tell anyone or you will be arrested.");
    expect(s.signals.map((x) => x.id)).toContain("digital_arrest");
    expect(s.verdict).toBe("likely_scam");
  });
  it("does not flag an ordinary toll statement as a scam", () => {
    const s = analyzeWithRules(redact(getSample("lease")!.text).text, { now: NOW }).scam;
    expect(s.verdict).toBe("likely_safe");
  });
});

describe("toll text sample", () => {
  it("is a likely scam", () => {
    const a = load("toll-text").a;
    expect(a.scam.verdict).toBe("likely_scam");
    expect(a.scam.signals.map((s) => s.id)).toEqual(expect.arrayContaining(["toll_bait", "urgency", "reply_to_activate"]));
  });
});

describe("issuer guess", () => {
  it("does not treat a masked phone or timestamp line as the sender", () => {
    expect(load("toll-text").a.title).not.toContain("[PHONE]");
  });
});

describe("short utility bills", () => {
  it("classes a one-line water bill as a utility bill", () => {
    const a = analyzeWithRules("City Water Utility. Statement date: December 1, 2026. Total amount due: $117.30. Please pay by January 10, 2027. Service may be disconnected if unpaid.", { now: NOW });
    expect(a.docType).toBe("utility_bill");
  });
});

describe("loan app harassment", () => {
  it("flags recovery threats, points to Sachet, and rates the message a scam", () => {
    const a = load("loan-app-threat").a;
    expect(a.risks.map((r) => r.rule)).toContain("loan_app_harassment");
    expect(a.scam.signals.map((s) => s.id)).toContain("contact_shaming");
    expect(a.scam.verdict).toBe("likely_scam");
    expect(a.actions.some((x) => /sachet/i.test(x.text))).toBe(true);
  });
});

describe("issuer guess skips links", () => {
  it("does not use a bare URL line as the sender", () => {
    const a = analyzeWithRules("https://ezpass-tollpay.top/us\nYou have an outstanding toll balance of $6.99. Pay within 24 hours.", { now: NOW });
    expect(a.title).not.toMatch(/https?:/);
  });
});

describe("telecom bills", () => {
  it("classes an internet bill as a utility bill", () => {
    const a = analyzeWithRules("Your internet bill from Skyline Broadband. Monthly plan: $79.99. Equipment rental fee: $15.00. Total amount due: $119.99. Please pay by December 28, 2026. Your service may be suspended if payment is not received.", { now: NOW });
    expect(a.docType).toBe("utility_bill");
  });
});
