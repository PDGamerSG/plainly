/**
 * Where to get free, official help for a given kind of document.
 * Only public bodies and established non-profits are listed, and the
 * list is chosen locally from the document type, scam verdict and region.
 */

import type { Analysis } from "@/lib/analysis";
import type { DocType } from "@/lib/analysis/types";
import type { Redaction } from "@/lib/analysis/redact";

export type Region = "us" | "uk" | "in" | "eu";

export const REGION_LABELS: Record<Region, string> = {
  us: "United States",
  uk: "United Kingdom",
  in: "India",
  eu: "European Union",
};

export interface HelpResource {
  name: string;
  url: string;
  what: string;
  phone?: string;
  /** Doc types this applies to. "scam" applies whenever the scam check is not clean. */
  for: (DocType | "scam" | "any")[];
}

const RESOURCES: Record<Region, HelpResource[]> = {
  us: [
    {
      name: "ReportFraud.ftc.gov",
      url: "https://reportfraud.ftc.gov/",
      what: "Report scams, fraud and bad business practices to the Federal Trade Commission.",
      for: ["scam", "message", "subscription_contract"],
    },
    {
      name: "IdentityTheft.gov",
      url: "https://www.identitytheft.gov/",
      what: "Step-by-step recovery plan if you shared personal or bank details.",
      for: ["scam"],
    },
    {
      name: "CFPB complaint portal",
      url: "https://www.consumerfinance.gov/complaint/",
      what: "Complain about a bank, lender, card issuer or debt collector. Companies must respond.",
      for: ["loan_credit", "legal_notice"],
    },
    {
      name: "No Surprises Help Desk",
      url: "https://www.cms.gov/medical-bill-rights",
      what: "Your rights against surprise medical bills and how to dispute one.",
      phone: "1-800-985-3059",
      for: ["medical_bill", "insurance"],
    },
    {
      name: "Taxpayer Advocate Service",
      url: "https://www.taxpayeradvocate.irs.gov/",
      what: "Free, independent help when an IRS problem is causing hardship or is not getting resolved.",
      for: ["tax_government"],
    },
    {
      name: "LawHelp.org",
      url: "https://www.lawhelp.org/",
      what: "Find free legal aid near you for housing, debt, benefits and work problems.",
      for: ["lease", "legal_notice", "employment", "any"],
    },
    {
      name: "HUD-approved housing counselors",
      url: "https://www.hud.gov/findacounselor",
      what: "Free advice on renting, eviction, foreclosure and mortgage problems.",
      for: ["lease"],
    },
    {
      name: "LIHEAP energy bill help",
      url: "https://www.acf.hhs.gov/ocs/low-income-home-energy-assistance-program-liheap",
      what: "Federal help with heating and cooling bills, and with avoiding a shut-off.",
      for: ["utility_bill"],
    },
    {
      name: "NFCC credit counseling",
      url: "https://www.nfcc.org/",
      what: "Non-profit credit counselors who help with debt plans and budgeting.",
      for: ["loan_credit", "legal_notice"],
    },
    {
      name: "Department of Labor: Worker.gov",
      url: "https://www.worker.gov/",
      what: "Wage, hours, leave and workplace rights, and how to file a complaint.",
      for: ["employment"],
    },
    {
      name: "Find your state attorney general",
      url: "https://www.naag.org/find-my-ag/",
      what: "State consumer protection offices take complaints about local businesses and landlords.",
      for: ["utility_bill", "subscription_contract", "any"],
    },
  ],
  uk: [
    {
      name: "Action Fraud",
      url: "https://www.actionfraud.police.uk/",
      what: "The UK's national service for reporting fraud and cybercrime.",
      for: ["scam", "message"],
    },
    {
      name: "Citizens Advice",
      url: "https://www.citizensadvice.org.uk/",
      what: "Free, confidential advice on debt, housing, work, benefits and consumer problems.",
      phone: "0800 144 8848",
      for: ["any"],
    },
    {
      name: "Financial Ombudsman Service",
      url: "https://www.financial-ombudsman.org.uk/",
      what: "Settles complaints with banks, lenders and insurers for free, after you complain to the company.",
      for: ["loan_credit", "insurance"],
    },
    {
      name: "Shelter",
      url: "https://england.shelter.org.uk/",
      what: "Housing advice for renters, including deposits, repairs and eviction.",
      for: ["lease"],
    },
    {
      name: "MoneyHelper",
      url: "https://www.moneyhelper.org.uk/",
      what: "Free, government-backed guidance on debt, pensions and money decisions.",
      for: ["loan_credit", "legal_notice", "tax_government"],
    },
    {
      name: "Acas",
      url: "https://www.acas.org.uk/",
      what: "Free advice on employment rights and workplace disputes.",
      for: ["employment"],
    },
  ],
  in: [
    {
      name: "National Cyber Crime Reporting Portal",
      url: "https://cybercrime.gov.in/",
      what: "Report online fraud. For money lost in the last few hours, call 1930 straight away.",
      phone: "1930",
      for: ["scam", "message"],
    },
    {
      name: "Sanchar Saathi (Chakshu)",
      url: "https://sancharsaathi.gov.in/",
      what: "Report suspected fraud calls, SMS and WhatsApp messages.",
      for: ["scam", "message"],
    },
    {
      name: "RBI Sachet",
      url: "https://sachet.rbi.org.in/",
      what: "Report unauthorised lenders, illegal loan apps and anyone taking deposits without RBI permission.",
      for: ["loan_credit", "legal_notice", "scam", "message"],
    },
    {
      name: "RBI Complaint Management System",
      url: "https://cms.rbi.org.in/",
      what: "Complain to the RBI Ombudsman about a bank, NBFC or payment app, after complaining to them first.",
      for: ["loan_credit", "legal_notice"],
    },
    {
      name: "National Consumer Helpline",
      url: "https://consumerhelpline.gov.in/",
      what: "Government help for consumer disputes with sellers, telecoms and service providers.",
      phone: "1915",
      for: ["utility_bill", "subscription_contract", "any"],
    },
    {
      name: "Insurance grievance (Bima Bharosa)",
      url: "https://bimabharosa.irdai.gov.in/",
      what: "IRDAI's portal for complaints against insurers.",
      for: ["insurance", "medical_bill"],
    },
    {
      name: "Income Tax e-Nivaran",
      url: "https://www.incometax.gov.in/",
      what: "Raise a grievance about an income tax notice or refund through the e-filing portal.",
      for: ["tax_government"],
    },
    {
      name: "NALSA legal aid",
      url: "https://nalsa.gov.in/",
      what: "Free legal services for eligible people through district legal services authorities.",
      phone: "15100",
      for: ["lease", "legal_notice", "employment"],
    },
  ],
  eu: [
    {
      name: "European Consumer Centres Network",
      url: "https://commission.europa.eu/live-work-travel-eu/consumer-rights-and-complaints/resolve-your-consumer-complaint/european-consumer-centres-network-ecc-net_en",
      what: "Free help with disputes against traders in another EU country.",
      for: ["any", "subscription_contract", "utility_bill"],
    },
    {
      name: "Your Europe: consumer rights",
      url: "https://europa.eu/youreurope/citizens/consumers/index_en.htm",
      what: "Plain guides to your rights on contracts, refunds, banking and unfair terms.",
      for: ["any", "loan_credit"],
    },
    {
      name: "FIN-NET",
      url: "https://finance.ec.europa.eu/consumer-finance-and-payments/retail-financial-services/financial-dispute-resolution-network-fin-net_en",
      what: "Finds the out-of-court complaint body for banks, insurers and investment firms in your country.",
      for: ["loan_credit", "insurance"],
    },
    {
      name: "Report to your national police",
      url: "https://www.europol.europa.eu/report-a-crime/report-cybercrime-online",
      what: "Europol lists each country's online reporting service for fraud and cybercrime.",
      for: ["scam", "message"],
    },
  ],
};

/** Best guess at the reader's region, from currency and the kinds of IDs masked. */
export function guessRegion(analysis: Analysis, redactions: Redaction[] = []): Region {
  const types = new Set(redactions.map((r) => r.type));
  if (types.has("aadhaar") || types.has("pan")) return "in";
  if (types.has("ssn")) return "us";
  const tally: Record<string, number> = {};
  for (const m of analysis.money) if (m.currency !== "%") tally[m.currency] = (tally[m.currency] ?? 0) + 1;
  const top = Object.entries(tally).sort((a, b) => b[1] - a[1])[0]?.[0];
  if (top === "INR") return "in";
  if (top === "GBP") return "uk";
  if (top === "EUR") return "eu";
  if (types.has("iban")) return "eu";
  return "us";
}

/** Resources for this document, most specific first. */
export function helpFor(analysis: Analysis, region: Region): HelpResource[] {
  const scammy = analysis.scam.verdict !== "likely_safe";
  const list = RESOURCES[region];
  const score = (r: HelpResource) => {
    if (scammy && r.for.includes("scam")) return 3;
    if (r.for.includes(analysis.docType)) return 2;
    if (r.for.includes("any")) return 1;
    return 0;
  };
  return list
    .map((r) => ({ r, s: score(r) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s)
    .map((x) => x.r)
    .slice(0, 5);
}
