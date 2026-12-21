import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { findLinks } from "../scam";
import { SCAMS } from "@/lib/scam-library";

const NOW = new Date(2026, 11, 22, 12);
const run = (t: string) => analyzeWithRules(redact(t).text, { now: NOW });

describe("scam library", () => {
  it.each(SCAMS.map((s) => [s.id, s.example]))("%s is a likely scam", (_id, example) => {
    expect(run(example).scam.verdict).toBe("likely_scam");
  });
});

describe("scams that used to be missed", () => {
  it.each([
    ["new number", "Hi mum, new number, send me £850"],
    ["fake order", "Your order #114-553 for a phone, $1,099.00, has been placed. If you did not place this order call us at +1 (808) 555-0117"],
    ["call-back invoice", "Invoice INV-2207. Your antivirus subscription has been renewed for $399.99. To cancel or request a refund call 1-888-555-0102."],
    ["electricity cut tonight", "Dear consumer your electricity will be disconnected tonight at 9.30 pm as last month bill was not updated. Contact our electricity officer 9876543210"],
    ["paid daily tasks", "Earn Rs 5000 daily from home. Like videos and get paid daily. Message HR on WhatsApp +91 91234 56789"],
    ["kidnap", "We have your daughter. Send $5,000 by Zelle now or you will not see her again"],
    ["grandchild in jail", "Grandma, it's me. I was in an accident and I'm in jail. Send $3,000 for bail through Zelle and don't tell mom"],
    ["refund link", "You are due a tax refund of £432.10. Claim it here: hmrc-refunds.co.uk/claim"],
    ["link without http", "Your payment failed. Update now: netflix-billing.support/login"],
    ["toll link without http", "Unpaid toll of $4.35. Pay at ezpass-pay.com/invoice"],
    ["PIN to receive money", "I sent a request on your UPI app. Accept it and enter your UPI PIN and the money will be credited"],
    ["safe account", "This is the bank fraud team. Your account is at risk. Transfer your balance to a safe account today"],
  ])("%s", (_name, text) => {
    expect(run(text).scam.verdict).toBe("likely_scam");
  });
});

describe("genuine messages that look a little like scams", () => {
  it.each([
    "482913 is your verification code. Don't share this code with anyone.",
    "Your OTP is 553102 for a payment of Rs 2,499. Valid for 10 minutes. Do not share this with anyone. We never ask for your OTP.",
    "We received a request to reset your password. Use this link to choose a new one: https://accounts.example.com/reset. If you didn't request this, ignore this email.",
    "We never ask for your PIN, password or CVV. Never share your PIN with anyone.",
    "Fraud alert: did you make a $212.40 purchase on card ending 4412? Reply YES or NO. We'll never ask for your password.",
    "Suspicious activity on your card ending 1234. If you did not make this purchase of $89.10, call the number on the back of your card.",
    "Rs 1,240.00 debited from your account. Not you? Call 18001234567.",
    "Your subscription has been renewed. $15.49 was charged to your card. Manage it at netflix.com/account",
    "Your parcel could not be delivered. We will try again tomorrow.",
    "Hi Mum, I got a new phone! Same number. See you Sunday x",
    "Your card was declined. Update your payment method in the app.",
    "Buy a $50 gift card this week and get $10 free.",
    "Your order #5521 has been confirmed. Total $48.20. Need to cancel? Contact us at 1-888-555-0177.",
    "Your parking fine of $75 is unpaid. Pay by January 8, 2027 at the clerk's office. If you do not respond, a warrant may be issued.",
    "Hi Dad, landed safely. Can you transfer 200 for the taxi when you get a chance?",
  ])("%s", (text) => {
    expect(run(text).scam.verdict).toBe("likely_safe");
  });

  it("warns about a same-day cut-off notice without calling it a scam", () => {
    const a = run("Final notice from Tri-County Power. Your electricity will be disconnected within 48 hours unless $212.40 is paid. Call customer service at 1-800-555-0132 or pay at tricountypower.com.");
    expect(a.scam.verdict).toBe("be_careful");
  });

  it("does not call a threat to pay in crypto advice", () => {
    expect(run("If you do not pay in bitcoin today we will send the video to your contacts.").scam.verdict).toBe("likely_scam");
  });
});

describe("links", () => {
  const hosts = (t: string) => findLinks(t).map((l) => l.host);
  it("finds links with and without a scheme", () => {
    expect(hosts("Go to irs-refund-portal.com, or https://usps.com/track. See netflix-billing.support/login")).toEqual([
      "irs-refund-portal.com",
      "usps.com",
      "netflix-billing.support",
    ]);
  });
  it("does not read ordinary text as a link", () => {
    expect(hosts("Paid Rs.500 at 9.30pm. See sec. 4.2 e.g. this one.In short, call me@home or mail [email]@example.com")).toEqual([]);
  });
  it("does not find a brand inside an unrelated word", () => {
    for (const d of ["purchase-orders.com", "firstgroups.com", "pineapple.com", "apple-orchard.com"])
      expect(run(`Our new site is ${d} and we hope you like it there.`).scam.signals.map((s) => s.id)).not.toContain("lookalike_link");
  });
});

describe("what the report says about a doubtful message", () => {
  it("never says a message is probably real", () => {
    for (const t of ["Your power will be disconnected tonight unless you act immediately.", "Enter your password at portal.example/login to confirm your identity.", ...SCAMS.map((s) => s.example)])
      expect(run(t).bottomLine).not.toMatch(/probably real/i);
  });
  it("puts the warning before any advice to pay", () => {
    const a = run("Your power will be disconnected tonight unless you act immediately. Amount due: $240.00.");
    expect(a.scam.verdict).toBe("be_careful");
    expect(a.bottomLine).toMatch(/warning signs/);
  });
});
