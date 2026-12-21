import { describe, expect, it } from "vitest";
import { amountDue, analyzeWithRules, nextDeadline, redact } from "..";
import { findMoney } from "../extract";

const NOW = new Date(2026, 11, 22, 12);
const run = (t: string) => analyzeWithRules(redact(t).text, { now: NOW });
const due = (t: string) => amountDue(run(t))?.amount;

describe("amounts by their role", () => {
  it.each([
    ["dot leaders", "Balance forward ...... $42.10\nPayment ...... -$42.10\nUsage ...... $84.19\nPlease pay this amount ...... $84.19", 84.19],
    ["a total named only by adding up", "Base fine $100.00\nState charge $145.00\nWhole bail $245.00\nPay by January 27, 2027", 245],
    ["plain figures under one currency", "Maintenance 2,800.00\nSinking fund 400.00\nTotal Rs. 3,200.00\nKindly pay by 10/01/2027", 3200],
    ["the next of several instalments", "Your remaining instalments are:\n1 January 2027   £152.00\n1 February 2027  £152.00", 152],
    ["one of equal parts", "Assessment $1,920.00, payable in three equal parts of $640.00. Part 1 is due January 15, 2027.", 640],
    ["the only price left", "The cost is £18 per child, to be paid through the school app by 15 January 2027.", 18],
    ["the fine now, not doubled", "Fine: $45.00\nPay by 01/10/2027. The fine doubles to $90.00 after that.", 45],
    ["the reader's part of a claim", "Total repair £890, of which we pay £640. Your excess of £250 is payable when you collect the car.", 250],
    ["a payment that changes", "Your membership goes up by £3 a month, so your next payment will be £41.00 instead of £38.00.", 41],
  ])("%s", (_name, text, amount) => {
    expect(due(text)).toBe(amount);
  });

  it.each([
    ["a rent change", "The monthly rent will go from $1,450 to $1,525 starting February 1, 2027."],
    ["a refund after tax was paid", "Tax payable Rs. 31,200\nTDS credited Rs. 44,750\nRefund amount Rs. 13,550"],
    ["a bank statement", "Opening balance £812.10. Money in £1,200.00. Money out £940.55. Closing balance £1,071.55."],
    ["a loan offer", "36 monthly payments of $158.77. Total cost of credit $715.72. This loan offer ends January 9, 2027."],
    ["money paid to the reader", "The court orders the defendant to pay you $2,300 by January 30, 2027."],
    ["a debt written off", "The $2,318.00 balance on your account has been written off."],
  ])("nothing for %s", (_name, text) => {
    expect(due(text)).toBeUndefined();
  });

  it("reads a dated payment row as a deadline", () => {
    const a = run("Your remaining instalments are:\n1 January 2027   £152.00\n1 February 2027  £152.00");
    expect(nextDeadline(a, "2026-12-22")?.date).toBe("2027-01-01");
  });

  it("reads lakhs, spaced symbols and bare table figures", () => {
    expect(findMoney("Booking Rs 1.5 lakh, total Rs.    4,275.00").map((m) => m.amount)).toEqual([150000, 4275]);
    expect(findMoney("Fees (₹)\nTuition 900\nYear 2026").map((m) => m.amount)).toEqual([900]);
    expect(findMoney("Meter 4410.00\nNo currency here")).toEqual([]);
  });
});

describe("polite scams", () => {
  const verdict = (t: string) => run(t).scam.verdict;
  it.each([
    ["borrowed phone", "Hi dad, my phone fell in the sink so this is a temporary number. Could you send £780 for me? I'll give it back on Monday."],
    ["code sent by mistake", "Hi, I accidentally sent my verification code to your phone. Could you text it back to me please?"],
    ["coached at the bank", "I'm calling from the security team at your bank. We've opened an account in your name. When you move the balance, tell the cashier it is for a kitchen."],
    ["money passes through you", "You will be our payment agent. Clients send payments to your account, you keep 5% and transfer the rest to our supplier."],
    ["unseen flat", "I'm working abroad so I can't show it to you. Send the first month and deposit (£950) to hold it and I will post you the keys."],
  ])("%s", (_name, text) => {
    expect(verdict(text)).toBe("likely_scam");
  });

  it.each([
    "Your parcel is held by customs. Import duty of £11.40 plus an £8 handling fee is payable before we can deliver it. Pay on our website or at your local depot.",
    "Can't talk now, in a meeting. Will call you at 6.",
    "Hi mum, my phone fell in the bath! Using Sam's until Friday. See you Sunday.",
    "Hi love, can you pick up a gift card for Tom's birthday? £20 is plenty.",
    "We've moved offices! Our bank details have not changed. If anyone tells you they have, call us first.",
    "Your car is ready. The bill is £312.40. We can't release the vehicle until it's paid, card or cash is fine.",
  ])("leaves this alone: %s", (text) => {
    expect(verdict(text)).toBe("likely_safe");
  });

  it("never calls a message a scam for its wording alone", () => {
    const a = run("Hi! I came across your picture and had to say hello. I'm a surgeon, a widower with one daughter. I took out my first profit last week.").scam;
    expect(a.signals.map((s) => s.id)).toEqual(["wording"]);
    expect(a.verdict).toBe("be_careful");
  });
});
