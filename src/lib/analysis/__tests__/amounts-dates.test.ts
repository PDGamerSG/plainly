import { describe, expect, it } from "vitest";
import { amountDue, analyzeWithRules, nextDeadline, redact } from "..";
import { findMoney, findRelativeDeadlines, usesDayFirst, wordsToNumber } from "../extract";
import { buildMathChecks } from "@/lib/mathchecks";
import { templateLetter } from "@/lib/letters";
import { getSample } from "@/lib/samples";

const NOW = new Date(2026, 11, 22, 12);
const TODAY = "2026-12-22";
const run = (t: string) => analyzeWithRules(redact(t).text, { now: NOW });
const due = (t: string) => amountDue(run(t))?.amount;
const next = (t: string) => nextDeadline(run(t), TODAY)?.date;

describe("amount to pay now", () => {
  it.each([
    ["before the due date over after it", "Electricity bill\nAmount payable by due date Rs 1,200.00\nAmount payable after due date Rs 1,260.00", 1200],
    ["after-due amount named by date", "Amount due: Rs 940\nIf paid after 05/01/2027: Rs 990", 940],
    ["card total over minimum", "Total amount due Rs 24,560.00\nMinimum amount due Rs 1,230.00", 24560],
    ["statement balance over minimum", "Minimum payment due: $35.00\nStatement balance: $1,240.55", 1240.55],
    ["the minimum when it is all there is", "Minimum payment due: $35.00 by January 9, 2027", 35],
    ["total amount to pay", "Total amount to pay: £86.20", 86.2],
    ["balance payable", "Balance payable ₹12,400", 12400],
    ["currency code after the figure", "Balance due 1,250 USD", 1250],
    ["European number", "Balance due 1.475,60 €", 1475.6],
    ["label above the figure", "Water services\nAmount due\n$84.10\nThank you", 84.1],
    ["total due over past due", "Past due amount $50.00\nTotal amount due $130.00", 130],
    ["total due over a previous balance", "Previous balance $420.00\nPayment received -$420.00\nTotal due $61.00", 61],
    ["balance after a deposit", "Invoice total $1,632.40\nDeposit paid $500.00\nBalance $1,132.40\nDue upon receipt", 1132.4],
    ["a tax demand", "Dated: 12/12/2026\nNet tax payable: Rs. 14,320\nPay within 30 days of receipt.", 14320],
    ["grand total over a subtotal", "Sub total Rs 1,180.00. GST Rs 212.40. Grand total Rs 1,392.40. Kindly pay within 15 days.", 1392.4],
    ["a missed instalment", "You have missed your December instalment of £162.00.", 162],
    ["discount still open", "Date of issue: 15 December 2026. The charge is £80. If you pay within 14 days it is reduced to £40.", 40],
  ])("%s", (_name, text, amount) => {
    expect(due(text)).toBe(amount);
  });

  it.each([
    ["paid in full", "Invoice total $300.00. Paid in full. Thank you."],
    ["no balance due", "Charges $120.00. Insurance paid $120.00. No balance due."],
    ["a zero balance", "Visit $95.00\nPaid $95.00\nBalance due: $0.00"],
    ["receipt", "Payment receipt\nReceipt no. 4471\nTotal $64.00\nPaid by card"],
    ["in credit", "Your balance now £42.10 in credit"],
    ["a claim in a dispute", "The plaintiff claims that you owe $3,000.00. The court has not decided."],
    ["a payslip", "Payslip. Gross pay £2,900.00. Tax £380.20. Net pay £2,519.80. Paid 23/12/2026."],
    ["a price in an offer", "Monthly plan $45 a month. Annual plan $480."],
  ])("nothing for %s", (_name, text) => {
    expect(due(text)).toBeUndefined();
  });

  it("does not read 'if paid in full' as paid", () => {
    expect(due("Amount due: $200.00. If paid in full by January 5, 2027, no interest is charged.")).toBe(200);
  });

  it("marks one amount as due and no more", () => {
    for (const id of ["medical-bill", "tax-notice", "power-disconnection", "pay-or-quit"])
      expect(run(getSample(id)!.text).money.filter((m) => m.kind === "due")).toHaveLength(1);
  });

  it("reads the insurance table when a PDF has collapsed its columns", () => {
    const a = run(getSample("insurance-eob")!.text.replace(/.*NOT A BILL.*/i, "").replace(/ {2,}/g, " "));
    expect(a.money.filter((m) => m.kind === "due").map((m) => m.amount)).toEqual([3190]);
  });

  it("keeps the largest amount in reports saved with several", () => {
    const item = (amount: number) => ({ id: "m", label: "Due", amount, currency: "USD", kind: "due" as const, evidence: { quote: "" } });
    expect(amountDue({ money: [item(35), item(900)] })?.amount).toBe(900);
  });

  it("uses the same amount in letters", () => {
    const a = run("Minimum payment due: $35.00\nStatement balance: $1,240.55");
    expect(templateLetter("payment_plan", a).body).toContain("$1,240.55");
  });

  it("tells a minus sign from a dash", () => {
    expect(findMoney("Fee - $50.00").map((m) => m.negative)).toEqual([false]);
    expect(findMoney("Paid  - $50.00, -$20 and $-5").map((m) => m.negative)).toEqual([true, true, true]);
  });
});

describe("dates", () => {
  it("reads day-first dates by country or by a neighbour", () => {
    expect(next("Bill amount ₹1,846. Due date 05/01/2027")).toBe("2027-01-05");
    expect(next("Total due £40.00. Pay by 05/01/2027")).toBe("2027-01-05");
    expect(next("Issued 25/12/2026. Reply by 05/01/2027")).toBe("2027-01-05");
    expect(next("Amount due $40.00. Pay by 01/05/2027")).toBe("2027-01-05");
    expect(next("Total due Rs 900. Due date: 08-Jan-27")).toBe("2027-01-08");
    expect(usesDayFirst("Pay $5 by 01/05/2027, billed 12/25/2026")).toBe(false);
  });

  it("counts days in figures, words and working days", () => {
    expect(wordsToNumber("one hundred and twenty-one")).toBe(121);
    const days = (t: string) => findRelativeDeadlines(t).map((r) => [r.days, r.business]);
    expect(days("within forty-five (45) days")).toEqual([[45, false]]);
    expect(days("You have twenty-one days from the date of this letter")).toEqual([[21, false]]);
    expect(days("within 10 business days")).toEqual([[10, true]]);
    const letter = (span: string) => next(`Notice date: December 18, 2026\nYou must reply within ${span} of receipt.`);
    expect(letter("30 days")).toBe("2027-01-17");
    expect(letter("forty-five (45) days")).toBe("2027-02-01");
    // December 18, 2026 is a Friday.
    expect(letter("ten business days")).toBe("2027-01-01");
  });

  it("counts from invoice terms and from a date named in the sentence", () => {
    expect(next("Invoice date: 14 December 2026\nTotal £84.80\nPayment terms: 14 days")).toBe("2026-12-28");
    expect(next("Fine amount €60. Pay within 30 days of 12/12/2026.")).toBe("2027-01-11");
  });

  it("does not turn the letter's own date into a deadline", () => {
    const a = run("December 22, 2026\n\nFinal notice dated December 22, 2026. You must respond within 30 days of the date of this letter.");
    expect(a.deadlines.map((d) => d.date)).toEqual(["2027-01-21"]);
  });

  it("does not treat what the sender will do as the reader's deadline", () => {
    expect(run("Notice date: December 18, 2026\nWe will respond to your request within 10 days.").deadlines).toEqual([]);
  });
});

describe("the bottom line on a demand", () => {
  it("does not tell people to file a tax demand away", () => {
    for (const t of ["Department of Revenue. Tax assessment notice. You owe tax for 2025. Total due $842.17.", "Income tax department. Notice of assessment for the tax year 2025. Contact this office."])
      expect(run(t).bottomLine).not.toMatch(/nothing alarming|keep it for your records/i);
  });
});

describe("adding up a bill", () => {
  const check = (t: string) => buildMathChecks(run(t), TODAY).find((c) => c.id === "line-items");
  it("subtracts payments printed without a minus sign", () => {
    expect(check("Office visit $2,400.00\nLab test $900.00\nInsurance paid $3,100.00\nAmount due $200.00")?.status).toBe("ok");
  });
  it("still reports a bill that does not add up", () => {
    expect(check("Office visit $240.00\nLab test $90.00\nAmount due $400.00")?.status).toBe("warn");
  });
  it("says nothing when it could not place a line", () => {
    expect(check("Office visit $240.00\nLab test $90.00\nMiscellaneous $70.00\nHandling $5.00\nAmount due $395.00")).toBeUndefined();
  });
});

describe("clauses that do not apply", () => {
  const rules = (t: string) => run(t).risks.map((r) => r.rule);
  it("reads foreclosure charges on a loan as prepayment", () => {
    const r = rules("Personal loan agreement. Loan amount Rs. 4,00,000. EMI Rs. 13,200. Interest rate 11% p.a. Foreclosure charges: 4% of the principal.");
    expect(r).toContain("prepayment_penalty");
    expect(r).not.toContain("eviction");
    expect(rules("The bank may begin foreclosure if the mortgage is not paid.")).toContain("eviction");
  });
  it("skips negated clauses and keeps real ones", () => {
    expect(rules("There is no cancellation fee. No binding arbitration applies. Late fee: None. Prepayment penalty: No.")).toEqual([]);
    expect(rules("This agreement will not automatically renew.")).not.toContain("auto_renewal");
    expect(rules("If payment is not received by the 5th, a late fee of $75 applies.")).toContain("late_fee");
    expect(rules("There is no cancellation fee in month one. After that a cancellation fee of $90 applies.")).toContain("early_termination");
  });
});
