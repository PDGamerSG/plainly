import type { Analysis, DocType } from "@/lib/analysis/types";
import { formatDate, formatMoney } from "@/lib/analysis/extract";
import { amountDue } from "@/lib/analysis/headline";
import type { CallLogEntry } from "@/lib/call-script";

export const LETTER_KINDS = [
  { id: "itemized_bill", label: "Request an itemized bill", for: ["medical_bill", "utility_bill", "other"] },
  { id: "dispute_charge", label: "Dispute a charge", for: ["medical_bill", "utility_bill", "loan_credit", "subscription_contract", "other"] },
  { id: "payment_plan", label: "Ask for a payment plan or hardship help", for: ["medical_bill", "utility_bill", "tax_government", "loan_credit", "legal_notice", "other"] },
  { id: "appeal", label: "Appeal a decision", for: ["insurance", "tax_government", "medical_bill", "other"] },
  { id: "cancel", label: "Cancel or give notice", for: ["lease", "subscription_contract", "loan_credit", "employment", "other"] },
  { id: "debt_validation", label: "Ask them to prove a debt", for: ["legal_notice", "medical_bill", "other"] },
  { id: "clarify_terms", label: "Ask questions before signing", for: ["lease", "loan_credit", "employment", "subscription_contract", "insurance", "other"] },
  { id: "report_scam", label: "Report a scam", for: ["message", "other"] },
  { id: "financial_assistance", label: "Apply for hospital financial assistance", for: ["medical_bill"] },
  { id: "credit_dispute", label: "Dispute an error on my credit report", for: ["legal_notice", "loan_credit", "other"] },
] as const satisfies readonly { id: string; label: string; for: readonly DocType[] }[];

export type LetterKind = (typeof LETTER_KINDS)[number]["id"];

export function suggestedLetters(a: Analysis): LetterKind[] {
  if (a.scam.verdict === "likely_scam") return ["report_scam"];
  const list = LETTER_KINDS.filter((k) => (k.for as readonly DocType[]).includes(a.docType)).map((k) => k.id);
  if (a.docType === "medical_bill") list.unshift("financial_assistance");
  if (a.risks.some((r) => r.rule === "duplicate_charge")) list.unshift("dispute_charge");
  return [...new Set(list)] as LetterKind[];
}

export interface LetterDetails {
  yourName?: string;
  notes?: string;
}

/**
 * A short letter that puts a phone call in writing. It repeats only what the reader
 * noted, so it is written on the device and never passed to an AI model.
 */
export function callConfirmation(a: Analysis, call: Pick<CallLogEntry, "date" | "who" | "reference" | "notes">, yourName = ""): { subject: string; body: string } {
  const from = a.facts.find((f) => f.label === "From")?.value ?? "[Organisation name]";
  const day = formatDate(call.date);
  const ref = call.reference.trim();
  const who = call.who.trim();
  const said = call.notes
    .split(/\n+/)
    .map((l) => l.replace(/^[-•]\s*/, "").trim())
    .filter(Boolean);
  return {
    subject: `Our phone call on ${day}${ref ? `, reference ${ref}` : ""}`,
    body: `To: ${from}\n\nHello,\n\nI am writing to confirm our phone call on ${day}${who ? `, when I spoke with ${who}` : ""}.${ref ? ` The reference number I was given is ${ref}.` : ""} The call was about: ${a.title}.\n\nThis is what I understood from the call:\n\n${(said.length ? said : ["[what was agreed]"]).map((l) => `- ${l}`).join("\n")}\n\nIf any of this does not match your records, please tell me in writing. Otherwise, please keep this message with my account and confirm that you have received it.\n\nThank you,\n\n${yourName.trim() || "[Your name]"}\n[Account number]\n[Phone or email]\n`,
  };
}

/** When US law gives rights only to a dispute sent in writing, a call is not enough. */
export function writtenDisputeRule(a: Analysis): "credit_card" | "debt" | undefined {
  if (a.docType === "legal_notice" && a.risks.some((r) => r.rule === "collections")) return "debt";
  if (a.docType === "loan_credit" && a.facts.concat({ label: "", value: a.title }).some((f) => /credit card|card statement/i.test(f.value))) return "credit_card";
  return undefined;
}

/** Offline letter templates, filled from the analysis. */
export function templateLetter(kind: LetterKind, a: Analysis, d: LetterDetails = {}): { subject: string; body: string } {
  const from = a.facts.find((f) => f.label === "From")?.value ?? "[Organisation name]";
  const due = amountDue(a);
  const dueText = due ? formatMoney(due.amount, due.currency) : "[amount]";
  const ref = "[account or reference number]";
  const name = d.yourName?.trim() || "[Your name]";
  const today = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });
  const dup = a.risks.find((r) => r.rule === "duplicate_charge");
  const notes = d.notes?.trim() ? `\n${d.notes.trim()}\n` : "";
  const sign = `\nThank you,\n\n${name}\n[Phone or email]\n`;
  const head = `${today}\n\nTo: ${from}\nRe: ${ref}\n\n`;

  switch (kind) {
    case "itemized_bill":
      return {
        subject: `Request for an itemized bill, ${ref}`,
        body: `${head}Dear Billing Department,\n\nPlease send me a fully itemized bill for this account, including the date of service, a description, the billing code (CPT/HCPCS) and the charge for each item, along with any payments and adjustments applied.\n\nPlease also confirm whether this bill has been submitted to my insurance and what they paid. While I review the itemized bill, I ask that the account not be sent to collections.${notes}${sign}`,
      };
    case "dispute_charge":
      return {
        subject: `Dispute of charges, ${ref}`,
        body: `${head}Dear Billing Department,\n\nI am writing to dispute the following on my statement:\n\n${dup ? `- ${dup.evidence.quote} (this charge appears more than once)\n` : "- [describe the charge]\n"}\nPlease review these charges, correct any errors, and send me an updated statement. I am not refusing to pay what I genuinely owe, and I ask that the disputed amount not be reported or sent to collections while this is reviewed.${notes}${sign}`,
      };
    case "payment_plan":
      return {
        subject: `Request for a payment plan, ${ref}`,
        body: `${head}Dear Sir or Madam,\n\nI received your statement showing ${dueText} due. I want to resolve this, but I am not able to pay the full amount at once.\n\nI would like to request:\n- an interest-free monthly payment plan, and\n- information about any financial assistance, hardship or discount programmes I may qualify for.\n\nPlease confirm in writing that no late fees will be added and the account will not be sent to collections while we agree on a plan.${notes}${sign}`,
      };
    case "appeal":
      return {
        subject: `Formal appeal, ${ref}`,
        body: `${head}Dear Appeals Office,\n\nI am writing to formally appeal the decision described in your letter. I believe the decision is incorrect because:\n\n- [explain the reason in one or two sentences]\n\nI have enclosed copies of supporting documents. Please confirm that you have received this appeal within the required time limit, and let me know if a hearing or any further information is needed.${notes}${sign}`,
      };
    case "cancel":
      return {
        subject: `Notice of cancellation / non-renewal, ${ref}`,
        body: `${head}Dear Sir or Madam,\n\nThis letter is my formal written notice that I am cancelling and do not wish to renew this agreement. Please treat this as notice under the cancellation or non-renewal terms of the agreement.\n\nPlease confirm in writing:\n- the final date of service,\n- any final amount due, and\n- that no further charges will be made.${notes}${sign}`,
      };
    case "debt_validation":
      return {
        subject: `Request for validation of debt, ${ref}`,
        body: `${head}Dear Sir or Madam,\n\nI am responding to your notice about a debt of ${dueText}. I am requesting that you validate this debt. Please provide:\n\n- the name of the original creditor,\n- an itemized statement showing how the amount was calculated, and\n- proof that you are authorised to collect it.\n\nUntil you provide this, please pause collection activity and do not report the debt to credit bureaus. This letter is not an acknowledgement that I owe the debt.${notes}${sign}`,
      };
    case "clarify_terms":
      return {
        subject: `Questions before signing`,
        body: `${head}Hello,\n\nBefore I sign, I would like written answers to a few questions:\n\n${(a.questions.length ? a.questions : ["[your question]"]).map((q) => `- ${q}`).join("\n")}\n\nI would also like to confirm whether any of the following terms can be changed or removed:\n\n${a.risks.slice(0, 4).map((r) => `- ${r.title}: "${r.evidence.quote}"`).join("\n") || "- [term]"}${notes}${sign}`,
      };
    case "financial_assistance":
      return {
        subject: `Request for financial assistance, ${ref}`,
        body: `${head}Dear Financial Counseling / Patient Financial Services,\n\nI received a bill for ${dueText} and I would like to apply for financial assistance (charity care) under your hospital's Financial Assistance Policy.\n\nPlease send me:\n- a copy of your Financial Assistance Policy and the plain-language summary,\n- the application form and a list of the documents you need, and\n- the income limits for free and discounted care.\n\nMy household has [number] people and our yearly income is about [amount]. Please also check whether care I already received, and any amounts I have already paid, can be covered.\n\nWhile my application is being reviewed, please place this account on hold and do not send it to collections or report it to credit bureaus.${notes}${sign}`,
      };
    case "credit_dispute":
      return {
        subject: `Dispute of inaccurate information on my credit report`,
        body: `${today}\n\nTo: [Equifax / Experian / TransUnion, or the company that reported it]\n\nI am disputing the following information on my credit report, which I believe is inaccurate or incomplete:\n\n- Company: ${from}\n- Account: ${ref}\n- What is wrong: [e.g. not my account, already paid, wrong balance, wrong late payment]\n\nPlease investigate and correct or delete this information. I understand you must complete your investigation, usually within 30 days, and send me the results and a free copy of my report if it changes.\n\nI have enclosed copies of documents that support my dispute and a copy of my identification.${notes}${sign}`,
      };
    case "report_scam":
      return {
        subject: `Report of a suspected scam message`,
        body: `${today}\n\nI received the message below and believe it is a scam. I did not click any links, share codes, or send money.\n\nWarning signs:\n${a.scam.signals.map((s) => `- ${s.title}`).join("\n")}\n\nThe sender claimed to be: ${from}\n\nWhere to report:\n- United States: reportfraud.ftc.gov\n- India: cybercrime.gov.in or call 1930\n- United States texts: forward the message to 7726 (SPAM) so your carrier can block it
- United Kingdom: forward texts to 7726, emails to report@phishing.gov.uk\n- Also tell the real organisation, using contact details from its official website.${notes}`,
      };
  }
}
