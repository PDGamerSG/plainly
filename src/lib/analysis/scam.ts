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
const SIGNALS: SignalRule[] = [
  {
    id: "urgency",
    title: "Pressure to act fast",
    weight: 16,
    pattern: /\b(immediately|urgent(?:ly)?|act now|right away|within (?:24|48) hours|today only|final (?:notice|warning)|last (?:chance|warning)|expires? today|time[- ]sensitive|as soon as possible)\b/i,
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
];

const SHORTENERS = /\b(bit\.ly|tinyurl\.com|t\.co|rb\.gy|is\.gd|cutt\.ly|ow\.ly|shorturl\.at|tiny\.cc|goo\.su)\b/i;
const RISKY_TLD = /\.(xyz|top|click|zip|mov|ru|tk|icu|live|buzz|gq|cf|ml|cam|rest|monster|sbs|cyou|quest)\b/i;
const LOOKALIKE = /(paypa1|amaz0n|app1e|micros0ft|g00gle|netf1ix|faceb00k|[a-z]+-(?:secure|verify|verification|login|update|support|alert|billing)\.|(?:secure|verify|login|update|account)-[a-z]+\.)/i;
const IP_URL = /https?:\/\/\d{1,3}(?:\.\d{1,3}){3}/i;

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
    if (LOOKALIKE.test(url)) push("lookalike_link", "Link imitates a known brand or uses words like 'secure' or 'verify'", 26, m.index);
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
