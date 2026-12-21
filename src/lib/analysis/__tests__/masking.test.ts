import { describe, expect, it } from "vitest";
import { analyzeWithRules, redact } from "..";
import { SAMPLES } from "@/lib/samples";
import { SCAMS } from "@/lib/scam-library";

const mask = (t: string) => redact(t).text;

describe("what gets masked", () => {
  it.each([
    ["all-caps name after a label", "Patient name: MARIA DELGADO", "Patient name: [NAME]"],
    ["all-caps label", "PATIENT NAME: MARIA DELGADO DATE OF SERVICE: 11/18/2026", "PATIENT NAME: [NAME] DATE OF SERVICE: 11/18/2026"],
    ["name with an initial", "Name: RAVI KUMAR S", "Name: [NAME]"],
    ["name on the next line", "Patient name:\nMaria Delgado", "Patient name:\n[NAME]"],
    ["To: with a person", "To: Jordan Ellis", "To: [NAME]"],
    ["title, first and last name", "Dear Mr. Farhan Qureshi,", "Dear Mr. [NAME],"],
    ["two titles", "Dear Mr. and Mrs. Tran,", "Dear Mr. and Mrs. [NAME],"],
    ["apostrophes and inner capitals", "Name: O'Brien McDonald", "Name: [NAME]"],
    ["ten digits after a verb", "Text 5552017788 to confirm", "Text [PHONE] to confirm"],
    ["Indian mobile without spaces", "WhatsApp 9876543210", "WhatsApp [PHONE]"],
    ["UK mobile", "Ring 07700 900123", "Ring [PHONE]"],
    ["international number", "+44 (0)20 7946 0182", "[PHONE]"],
    ["SSN without dashes", "SSN 123456789", "SSN [SSN]"],
    ["SSN with spaces", "SSN: 123 45 6789", "SSN: [SSN]"],
    ["date of birth", "DOB: 14/03/1984", "DOB: [DOB]"],
    ["date of birth in words", "Date of birth: March 14, 1984", "Date of birth: [DOB]"],
    ["medical record number", "MRN: 00482913", "MRN: [ID ••13]"],
    ["passport", "Passport No. K1234567", "Passport No. [PASSPORT]"],
    ["UPI ID", "Pay ravi.k@okaxis", "Pay [UPI ID]@okaxis"],
    ["account number in groups", "Account number: 1234 5678 9012", "Account number: [ID ••12]"],
    ["Indian address", "14/2 MG Road, Bengaluru", "[ADDRESS], Bengaluru"],
  ])("%s", (_name, input, expected) => {
    expect(mask(input)).toBe(expected);
  });

  it.each([
    "Amount due: $1,250.00 by 12/01/2027 or 2026-12-14",
    "Invoice 12500.00 dated 2026-12-14",
    "Policy 2026-27 premium Rs. 18,500",
    "Call 1800 123 4567 or 1912 for help",
    "Dear Customer",
    "Dear Hiring Manager",
    "Dear Homeowners",
    "Hi Mum, call me",
    "To: Payroll",
    "To: Maple Court Management LLC",
    "In 2026 Ashgrove County Court heard the case",
    "Your tour of Sri Lanka",
    "482913 is your code",
  ])("leaves this alone: %s", (input) => {
    expect(mask(input)).toBe(input);
  });
});

describe("masking twice", () => {
  const texts = [
    ...SAMPLES.map((s) => s.text),
    ...SCAMS.map((s) => s.example),
    "Dear Mr. Farhan Qureshi,\nPatient: Mrs. LAKSHMI R\nMr. and Mrs. Tran\nDOB: 1/2/1980\nPassport K1234567\nravi@okaxis a.b@c.co\nSSN 123 45 6789 +91 98765 43210\n14/2 MG Road",
  ];
  it("changes nothing the second time", () => {
    for (const t of texts) {
      const once = mask(t);
      expect(redact(once)).toEqual({ text: once, redactions: [] });
    }
  });
});

describe("hostile input", () => {
  // Each of these is 60,000 characters, the most the server accepts. "a.a.a." used to take 11 seconds at a quarter of that.
  it.each(["a.", "1", " ", "a", "A", "\n", "$1", "$1\n", "a@", "1-", "1 ", "1,", "1.", "1/1/26 ", "Dear ", "account ", "one hundred ", "deposit it keep ", "http://a."])(
    "handles repeated %j quickly",
    (unit) => {
      const text = unit.repeat(Math.ceil(60_000 / unit.length)).slice(0, 60_000);
      const start = process.cpuUsage();
      analyzeWithRules(redact(text).text);
      const used = process.cpuUsage(start);
      // About 0.1 s on an idle machine. The limit is loose so a busy one does not fail it.
      expect((used.user + used.system) / 1e6).toBeLessThan(3);
    },
    30_000,
  );
});
