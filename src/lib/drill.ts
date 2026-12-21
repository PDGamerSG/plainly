/**
 * "Real or scam?" practice messages. All senders, numbers and links are
 * fictional. `tells` are exact pieces of the text that give a scam away;
 * for genuine messages they are the pieces that make it trustworthy.
 */

import type { Lang } from "./rehearse";

export interface DrillItem {
  id: string;
  channel: "sms" | "email" | "letter";
  from: string;
  text: string;
  isScam: boolean;
  tells: string[];
  why: Record<Lang, string>;
}

export const DRILL: DrillItem[] = [
  {
    id: "toll",
    channel: "sms",
    from: "+1 (555) 010-0147",
    text: "Final notice: your vehicle has an unpaid toll of $4.15. Pay within 24 hours to avoid a $50 late fee and suspension of your registration: https://toll-services-pay.top/us",
    isScam: true,
    tells: ["within 24 hours", "suspension of your registration", "https://toll-services-pay.top/us"],
    why: {
      en: "A tiny amount with a big threat and a short clock. Toll agencies bill by post or in your account, not through a link from a personal number.",
      hi: "छोटी रकम, बड़ी धमकी और बहुत कम समय। टोल एजेंसी चिट्ठी या आपके खाते में बिल भेजती है, किसी निजी नंबर से लिंक नहीं।",
    },
  },
  {
    id: "otp",
    channel: "sms",
    from: "NRTHBK",
    text: "482913 is the one-time code for your payment of Rs. 1,249.00 at Lotus Grocers. Do not share it with anyone, including bank staff. Not you? Block your card in the Northbank app.",
    isScam: false,
    tells: ["Do not share it with anyone, including bank staff", "in the Northbank app"],
    why: {
      en: "It gives you a code and tells you to keep it secret. It never asks you to send the code or open a link. If you did not start this payment, block the card in the app yourself.",
      hi: "यह आपको कोड देता है और गोपनीय रखने को कहता है। न कोड माँगता है, न लिंक खुलवाता है। अगर भुगतान आपने शुरू नहीं किया, तो ऐप में खुद कार्ड ब्लॉक करें।",
    },
  },
  {
    id: "kyc",
    channel: "sms",
    from: "+91 90000 00142",
    text: "Dear customer, your Northbank account will be blocked today due to pending KYC. Update PAN immediately: http://northbank-kyc-verify.in/update or call officer Mr Sharma 9000000142",
    isScam: true,
    tells: ["blocked today", "http://northbank-kyc-verify.in/update", "call officer Mr Sharma 9000000142"],
    why: {
      en: "Banks do not finish KYC through a texted link or an \"officer's\" mobile number. The bank's name inside a longer web address does not make it the bank's site.",
      hi: "बैंक KYC मैसेज के लिंक या किसी \"अधिकारी\" के मोबाइल नंबर से नहीं करते। लंबे पते में बैंक का नाम होने से वह बैंक की वेबसाइट नहीं बन जाती।",
    },
  },
  {
    id: "dentist",
    channel: "sms",
    from: "Maple Dental",
    text: "Reminder: you have an appointment at Maple Dental on Thursday, January 7 at 10:30 AM. Reply C to confirm or call the office to reschedule. Please arrive 10 minutes early.",
    isScam: false,
    tells: ["appointment at Maple Dental on Thursday, January 7 at 10:30 AM", "call the office to reschedule"],
    why: {
      en: "It is about something you would already know, asks for no money or personal details, and has no link. If you have no such appointment, ignore it.",
      hi: "यह ऐसी बात है जो आपको पहले से पता होगी। न पैसे माँगे, न निजी जानकारी, न कोई लिंक। अगर ऐसा अपॉइंटमेंट नहीं है, तो अनदेखा करें।",
    },
  },
  {
    id: "mum",
    channel: "sms",
    from: "+44 7700 900142",
    text: "Hi mum, I dropped my phone in the sink, this is my new number. I can't get into my bank app and a bill is due today. Can you send £640 to a friend's account? I'll pay you back tomorrow x",
    isScam: true,
    tells: ["this is my new number", "due today", "send £640 to a friend's account"],
    why: {
      en: "New number, sudden emergency, money to a stranger's account. Call the old number, or ask something only your child would know.",
      hi: "नया नंबर, अचानक मुसीबत और किसी अनजान के खाते में पैसे। पुराने नंबर पर फ़ोन करें, या कोई ऐसी बात पूछें जो सिर्फ़ आपका बच्चा जानता हो।",
    },
  },
  {
    id: "powerbill",
    channel: "email",
    from: "billing@cityelectric.example",
    text: "Your December statement is ready. Account ending 4471. Amount due: $86.40 by January 12, 2027. AutoPay is on, so there is nothing you need to do. To view your bill, sign in to your account the way you normally do.",
    isScam: false,
    tells: ["there is nothing you need to do", "sign in to your account the way you normally do"],
    why: {
      en: "No pressure and no link to follow. It sends you to the account you already use, which is the safe way to check any bill.",
      hi: "कोई दबाव नहीं, कोई लिंक नहीं। यह आपको उसी खाते में जाने को कहता है जो आप पहले से इस्तेमाल करते हैं। बिल जाँचने का यही सुरक्षित तरीका है।",
    },
  },
  {
    id: "refund",
    channel: "email",
    from: "support@tax-refund-dept.example",
    text: "You are eligible for an unclaimed tax refund of $1,204.33. This offer expires today. To receive your payment, confirm your identity and enter your card details at http://claim-tax-refund.top/verify",
    isScam: true,
    tells: ["expires today", "enter your card details", "http://claim-tax-refund.top/verify"],
    why: {
      en: "Refunds do not expire in a day, and a tax office never needs your card number to pay you.",
      hi: "रिफ़ंड एक दिन में ख़त्म नहीं होता, और पैसे देने के लिए टैक्स विभाग को आपके कार्ड नंबर की ज़रूरत नहीं होती।",
    },
  },
  {
    id: "parcel-ok",
    channel: "sms",
    from: "ParcelNow",
    text: "ParcelNow: your order from Birch & Co was left with your neighbour at no. 14 at 2:12 PM. No action needed.",
    isScam: false,
    tells: ["was left with your neighbour at no. 14", "No action needed"],
    why: {
      en: "A plain update: no fee, no link, nothing to fill in. Delivery scams nearly always ask for a small payment or your address.",
      hi: "सीधी सूचना: न फ़ीस, न लिंक, न कुछ भरना। डिलीवरी वाले धोखे लगभग हमेशा छोटी रकम या पता माँगते हैं।",
    },
  },
  {
    id: "arrest",
    channel: "sms",
    from: "+91 90000 00177",
    text: "CBI NOTICE: a parcel in your name contained illegal items. You are under digital arrest. Join the video call immediately and do not tell anyone. Transfer Rs 49,000 for verification or police will come to your home.",
    isScam: true,
    tells: ["You are under digital arrest", "do not tell anyone", "Transfer Rs 49,000 for verification"],
    why: {
      en: "There is no such thing as a digital arrest in Indian law. No agency arrests people over video or takes money to verify them. Call 1930.",
      hi: "भारतीय कानून में \"डिजिटल अरेस्ट\" जैसा कुछ नहीं है। कोई एजेंसी वीडियो पर गिरफ़्तार नहीं करती और जाँच के नाम पर पैसे नहीं लेती। 1930 पर फ़ोन करें।",
    },
  },
  {
    id: "cardalert",
    channel: "sms",
    from: "NRTHBK",
    text: "Northbank: a payment of $312.80 at Harbor Electronics was declined because it looked unusual. If this was you, no action is needed. If not, call the number on the back of your card.",
    isScam: false,
    tells: ["call the number on the back of your card"],
    why: {
      en: "It sounds alarming, but it sends you to a number you already have. A scammer would give you theirs.",
      hi: "सुनने में डरावना है, पर यह आपको वही नंबर देता है जो आपके कार्ड पर पहले से है। ठग अपना नंबर देता।",
    },
  },
  {
    id: "job",
    channel: "sms",
    from: "+1 (555) 010-0163",
    text: "Hello! I'm Emily from TalentBridge. We offer a remote part-time job, earn $300 to $600 a day by liking videos, no experience needed. Limited spots today. Message me on WhatsApp +1 555 010 0163 to start.",
    isScam: true,
    tells: ["earn $300 to $600 a day by liking videos", "Limited spots today", "Message me on WhatsApp"],
    why: {
      en: "Very high pay for almost no work, offered out of the blue on a chat app. These jobs pay a little at first, then ask you to deposit money.",
      hi: "लगभग बिना काम के बहुत ज़्यादा पैसे, वह भी अचानक चैट ऐप पर। ऐसे काम पहले थोड़ा देते हैं, फिर आपसे पैसे जमा करवाते हैं।",
    },
  },
  {
    id: "school",
    channel: "letter",
    from: "Greenfield Public School",
    text: "Dear Parent, the fee for the January to March term is Rs. 14,500, due by 15 January 2027. Pay at the school office or through the parent portal, as in earlier terms. A receipt will be given. For questions, visit the accounts desk between 9 am and 1 pm.",
    isScam: false,
    tells: ["as in earlier terms", "visit the accounts desk between 9 am and 1 pm"],
    why: {
      en: "It asks for money, but gives weeks of notice, uses the payment route you already know, and invites questions in person.",
      hi: "पैसे माँगता है, पर हफ़्तों का समय देता है, भुगतान का जाना-पहचाना तरीका बताता है और सामने आकर पूछने को कहता है।",
    },
  },
  {
    id: "invoice",
    channel: "email",
    from: "billing-team@secure-orders.example",
    text: "Thank you for your order. $499.99 will be charged to your account today for a 3-year PC protection plan. If you did not authorize this payment, call our refund department immediately at +1 (555) 010-0188 to cancel.",
    isScam: true,
    tells: ["$499.99 will be charged to your account today", "call our refund department immediately at +1 (555) 010-0188"],
    why: {
      en: "There was no order. The point is to make you phone them, then talk you into remote access or a \"refund\" that takes your money. Check your card account instead.",
      hi: "ऐसा कोई ऑर्डर था ही नहीं। मक़सद है कि आप घबराकर फ़ोन करें, फिर वे रिमोट ऐप या \"रिफ़ंड\" के नाम पर पैसे ले लें। इसके बजाय अपना कार्ड खाता देखें।",
    },
  },
  {
    id: "reset",
    channel: "email",
    from: "no-reply@riverlibrary.example",
    text: "You asked to reset the password for your River Library account a moment ago. The link in this email works for 30 minutes. If you did not ask for this, you can ignore this email and your password will stay the same.",
    isScam: false,
    tells: ["You asked to reset the password", "you can ignore this email and your password will stay the same"],
    why: {
      en: "Fine if you just asked for it. The honest sign is the last line: ignoring it costs you nothing. If you did not ask, do exactly that.",
      hi: "अगर आपने अभी माँगा है तो ठीक है। भरोसे की बात आख़िरी लाइन है: अनदेखा करने से कोई नुकसान नहीं। अगर नहीं माँगा, तो वही करें।",
    },
  },
];

/** A round with equal numbers of scams and genuine messages, in random order. */
export function drawRound(size = 8, random: () => number = Math.random): DrillItem[] {
  const shuffle = <T,>(xs: T[]): T[] => {
    const a = [...xs];
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };
  const half = Math.floor(size / 2);
  return shuffle([...shuffle(DRILL.filter((d) => d.isScam)).slice(0, half), ...shuffle(DRILL.filter((d) => !d.isScam)).slice(0, size - half)]);
}

export interface DrillScore {
  caught: number;
  scams: number;
  trusted: number;
  genuine: number;
}

export function scoreRound(items: DrillItem[], answers: Record<string, boolean>): DrillScore {
  const s: DrillScore = { caught: 0, scams: 0, trusted: 0, genuine: 0 };
  for (const d of items) {
    if (d.isScam) {
      s.scams++;
      if (answers[d.id] === true) s.caught++;
    } else {
      s.genuine++;
      if (answers[d.id] === false) s.trusted++;
    }
  }
  return s;
}

/** Splits a message into plain and highlighted runs. */
export function markTells(text: string, tells: string[]): { text: string; mark: boolean }[] {
  const spans = tells
    .map((t) => ({ start: text.indexOf(t), end: text.indexOf(t) + t.length }))
    .filter((s) => s.start >= 0)
    .sort((a, b) => a.start - b.start);
  const out: { text: string; mark: boolean }[] = [];
  let at = 0;
  for (const s of spans) {
    if (s.start < at) continue;
    if (s.start > at) out.push({ text: text.slice(at, s.start), mark: false });
    out.push({ text: text.slice(s.start, s.end), mark: true });
    at = s.end;
  }
  if (at < text.length) out.push({ text: text.slice(at), mark: false });
  return out;
}
