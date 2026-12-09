import type { ScamAssessment, ScamSignal } from "./types";
import { evidenceFor, segmentAt, type Segment } from "./extract";

interface SignalRule {
  id: string;
  title: string;
  weight: number;
  pattern: RegExp;
}

/**
 * Signals drawn from common scam playbooks: pressure, threats, unusual
 * payment rails, credential requests, and lookalike links.
 */
export const SIGNALS: SignalRule[] = [
  {
    id: "urgency",
    title: "Pressure to act fast",
    weight: 16,
    pattern: /\b(immediately|urgent(?:ly)?|act now|right away|within \d{1,2} hours|in the next \d{1,2} hours|today only|final (?:notice|warning)|last (?:chance|warning)|expires? today|time[- ]sensitive|as soon as possible)\b/i,
  },
  {
    id: "account_threat",
    title: "Threat that your account will be closed or frozen",
    weight: 14,
    pattern: /\b(account (?:will be |has been )?(?:suspended|locked|closed|frozen|deactivated|blocked|restricted|on hold)|(?:suspend|deactivate|block|close) your account|kyc (?:update|expired|pending))\b/i,
  },
  {
    id: "legal_threat",
    title: "Threat of arrest, police or legal trouble",
    weight: 22,
    pattern: /\b(arrest(?:ed)?|warrant|police|deport(?:ation|ed)?|jail|prosecut(?:e|ion)|criminal (?:case|charges)|lawsuit will be filed)\b/i,
  },
  {
    id: "unusual_payment",
    title: "Asks for gift cards, crypto or wire transfer",
    weight: 28,
    pattern: /\b(gift ?cards?|itunes card|google play card|steam card|bitcoin|btc|usdt|crypto(?:currency)?|wire (?:the )?(?:money|funds|transfer)|western union|moneygram|bitcoin atm)\b/i,
  },
  {
    id: "credentials",
    title: "Asks for a password, PIN or one-time code",
    weight: 26,
    pattern: /\b(password|passcode|\bpin\b|otp|one[- ]time (?:code|password)|verification code|security code|cvv|login details|upi pin|confirm your (?:identity|account|card details)|verify your (?:identity|account|payment|card|details))\b/i,
  },
  {
    id: "remote_access",
    title: "Asks you to install remote-access software",
    weight: 26,
    pattern: /\b(anydesk|teamviewer|quick ?support|remote (?:access|desktop)|screen ?share)\b/i,
  },
  {
    id: "prize",
    title: "Prize, lottery or too-good-to-be-true offer",
    weight: 18,
    pattern: /\b(you(?:'ve| have)? (?:won|been selected)|congratulations|lottery|jackpot|claim your (?:prize|reward|gift)|free (?:gift|iphone|vacation)|cash prize|unclaimed (?:funds|refund))\b/i,
  },
  {
    id: "generic_greeting",
    title: "Generic greeting instead of your name",
    weight: 6,
    pattern: /\b(dear (?:customer|user|valued (?:customer|member|client)|sir\/madam|sir or madam|account holder|beneficiary))\b/i,
  },
  {
    id: "secrecy",
    title: "Asks you to keep it secret",
    weight: 16,
    pattern: /\b(do not (?:tell|share this with|inform)|don't tell|keep (?:this|it) (?:confidential|secret|between us))\b/i,
  },
  {
    id: "overpayment",
    title: "Overpayment or refund that needs sending back",
    weight: 18,
    pattern: /\b(overpaid|overpayment|refund (?:the )?(?:difference|excess)|send (?:back|the difference))\b/i,
  },
  {
    id: "upfront_fee",
    title: "Fee required before you receive money or a job",
    weight: 20,
    pattern: /\b(registration fee|processing fee|clearance fee|release fee|advance fee|security deposit (?:for|to) (?:the )?job|pay (?:a )?(?:small )?fee to (?:receive|claim|release))\b/i,
  },
  {
    id: "delivery_bait",
    title: "Package delivery problem with a link",
    weight: 12,
    pattern: /\b(package|parcel|shipment|delivery) (?:could not be delivered|is on hold|is pending|failed|redelivery|address (?:incomplete|invalid))\b/i,
  },
  {
    id: "toll_bait",
    title: "Unpaid toll or fine with a payment link",
    weight: 18,
    pattern: /\b(unpaid (?:toll|tolls|road toll|fine|parking (?:fine|ticket))|toll (?:balance|violation|invoice) (?:is |remains )?(?:outstanding|overdue|due)|e-?z ?pass|sunpass|fastrak|txtag|peach pass|outstanding toll|fastag (?:blocked|recharge|kyc)|e-?challan)\b/i,
  },
  {
    id: "task_job",
    title: "Easy online job or tasks that pay too well",
    weight: 20,
    pattern: /\b(earn (?:up to )?[$₹£€]?\s?\d[\d,]*\s*(?:per|a|\/)\s*(?:day|hour)|work from home (?:and )?earn|(?:like|rate|review) (?:videos|products|hotels|apps) (?:and|to) earn|daily (?:salary|commission)|part[- ]time job (?:offer|opportunity).{0,40}(?:whatsapp|telegram)|complete (?:simple )?tasks)\b/i,
  },
  {
    id: "wrong_number",
    title: "Friendly 'wrong number' opener from a stranger",
    weight: 10,
    pattern: /\b(is this [A-Z][a-z]+\?|sorry,? (?:wrong number|i (?:think i )?(?:have|got) the wrong number)|did we meet at|long time no see,? (?:how are you|remember me))/i,
  },
  {
    id: "investment_promise",
    title: "Guaranteed or very high investment returns",
    weight: 28,
    pattern: /\b(guarantee[sd]? (?:\d{1,3}(?:\.\d+)?% )?(?:daily |weekly |monthly )?(?:returns?|profits?|income)|double your (?:money|investment)|risk[- ]free (?:returns?|investment|profit)|\d{1,3}(?:\.\d+)?% (?:daily|weekly|monthly) (?:returns?|profits?)|trading (?:signals|group|mentor)|vip (?:trading|investment) group)\b/i,
  },
  {
    id: "digital_arrest",
    title: "Officials threatening you over a video call or parcel",
    weight: 30,
    pattern: /\b(digital arrest|(?:cbi|ed|ncb|narcotics|customs|cyber cell|trai|crime branch) (?:officer|official|department|case)|parcel (?:contains|containing|with) (?:drugs|illegal|contraband|passports)|money laundering case|(?:stay|remain) on (?:the )?video call|your (?:aadhaar|sim|number) (?:is |has been )?(?:linked|used) (?:in|for|to) (?:a )?(?:crime|illegal))\b/i,
  },
  {
    id: "contact_shaming",
    title: "Threatens to message your contacts or share your photos",
    weight: 30,
    pattern: /\b((?:send|message|call|inform|tell|share (?:it )?with) (?:all |each of )?your (?:contacts|contact list|family|relatives|friends|colleagues|employer|office)|(?:morphed|obscene|nude|edited) (?:photos?|pictures?|images?)|(?:fraud|defaulter|chor|cheater) (?:poster|photo|message)s?|make you (?:viral|famous)|post (?:your )?(?:photo|picture) (?:on|in) (?:social media|whatsapp groups?|facebook))\b/i,
  },
  {
    id: "reply_to_activate",
    title: "Asks you to reply so a blocked link starts working",
    weight: 18,
    pattern: /\breply (?:with )?["'(]?(?:y|yes|1)\b["')]?.{0,60}\b(?:activate|enable|open|click) (?:the |this )?link|copy (?:the |this )?link into your browser\b/i,
  },
  {
    id: "bank_impersonation",
    title: "Claims to be your bank's fraud team",
    weight: 14,
    pattern: /\b((?:bank|card) fraud (?:alert|department|team)|did you (?:attempt|authori[sz]e|make) (?:a |this )?(?:purchase|transaction|payment)|reply (?:yes|y) or (?:no|n)|suspicious (?:transaction|activity) (?:on|in) your (?:account|card))\b/i,
  },
];

const SHORTENERS = /\b(bit\.ly|tinyurl\.com|t\.co|rb\.gy|is\.gd|cutt\.ly|ow\.ly|shorturl\.at|tiny\.cc|goo\.su)\b/i;
const RISKY_TLD = /\.(xyz|top|click|zip|mov|ru|tk|icu|live|buzz|gq|cf|ml|cam|rest|monster|sbs|cyou|quest)\b/i;
const LOOKALIKE = /(paypa1|amaz0n|app1e|micros0ft|g00gle|netf1ix|faceb00k|[a-z]+-(?:secure|verify|verification|login|update|support|alert|billing)\.|(?:secure|verify|login|update|account)-[a-z]+\.)/i;
const IP_URL = /https?:\/\/\d{1,3}(?:\.\d{1,3}){3}/i;

/** Brands scammers put inside their own domains, with the official domains they really use. */
const BRANDS: Record<string, string[]> = {
  usps: ["usps.com"], fedex: ["fedex.com"], ups: ["ups.com"], dhl: ["dhl.com"], indiapost: ["indiapost.gov.in"],
  ezpass: ["e-zpassny.com", "ezpassnj.com", "ezpassva.com", "ezpassmd.com", "ezpassde.com", "ezpass.csc.paturnpike.com"],
  sunpass: ["sunpass.com"], fastrak: ["bayareafastrak.org", "thetollroads.com"],
  paypal: ["paypal.com"], amazon: ["amazon.com", "amazon.in"], netflix: ["netflix.com"], apple: ["apple.com"],
  irs: ["irs.gov"], chase: ["chase.com"], wellsfargo: ["wellsfargo.com"],
  sbi: ["sbi.co.in", "onlinesbi.sbi", "sbi.bank.in"], hdfc: ["hdfcbank.com", "hdfc.bank.in"], icici: ["icicibank.com", "icici.bank.in"],
  axis: ["axisbank.com"], paytm: ["paytm.com"], phonepe: ["phonepe.com"], fastag: ["npci.org.in", "ihmcl.co.in"],
};

/** A link whose domain names a brand but is not one of that brand's real domains. */
function brandImpersonation(url: string): boolean {
  const host = url.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "").split(/[/?#]/)[0].toLowerCase();
  const flat = host.replace(/[-.]/g, "");
  return Object.entries(BRANDS).some(
    ([brand, official]) => flat.includes(brand) && !official.some((d) => host === d || host.endsWith(`.${d}`)),
  );
}

export function assessScam(text: string, segs: Segment[], opts: { isMessage: boolean }): ScamAssessment {
  const signals: ScamSignal[] = [];
  const push = (id: string, title: string, weight: number, index: number) => {
    const seg = segmentAt(segs, index);
    if (!seg || signals.some((s) => s.id === id)) return;
    signals.push({ id, title, weight, evidence: evidenceFor(seg) });
  };

  for (const s of SIGNALS) {
    const m = new RegExp(s.pattern.source, s.pattern.flags.replace("g", "")).exec(text);
    if (m) push(s.id, s.title, s.weight, m.index);
  }

  const urlRe = /\b(?:https?:\/\/|www\.)[^\s<>"')]+/gi;
  let m: RegExpExecArray | null;
  while ((m = urlRe.exec(text))) {
    const url = m[0];
    if (IP_URL.test(url)) push("ip_link", "Link points to a raw IP address", 24, m.index);
    if (SHORTENERS.test(url)) push("short_link", "Shortened link hides the real destination", 14, m.index);
    if (LOOKALIKE.test(url) || brandImpersonation(url)) push("lookalike_link", "Link imitates a known brand or uses words like 'secure' or 'verify'", 26, m.index);
    if (RISKY_TLD.test(url)) push("risky_tld", "Link uses a domain ending often used in scams", 12, m.index);
  }
  const emailDomain = /\[email\]@([a-z0-9.-]+)/gi;
  while ((m = emailDomain.exec(text))) {
    const d = m[1];
    if (LOOKALIKE.test(d + ".") || RISKY_TLD.test("." + d.split(".").pop())) {
      push("lookalike_sender", "Sender address looks like an imitation", 22, m.index);
    } else if (/\b(gmail|yahoo|outlook|hotmail|proton)\./i.test(d) && /\b(bank|irs|tax|support|billing|security)\b/i.test(text)) {
      push("free_email_official", "Claims to be an official body but uses a free email account", 16, m.index);
    }
  }

  let score = signals.reduce((a, s) => a + s.weight, 0);
  // Documents with several signals compound. A long contract mentioning "password" once does not.
  if (!opts.isMessage) score *= 0.55;
  if (signals.length >= 3) score += 10;
  score = Math.max(0, Math.min(100, Math.round(score)));
  const verdict = score >= 55 ? "likely_scam" : score >= 25 ? "be_careful" : "likely_safe";
  signals.sort((a, b) => b.weight - a.weight);
  return { score, verdict, signals };
}
