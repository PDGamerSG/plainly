/**
 * Rehearse a phone call before making it. The other side is played by a
 * script built from the reader's own document, and a checklist of things
 * worth saying fills in as they are said.
 *
 * Everything here is plain rules, so it works with no AI key and offline.
 * With a model connected, only the representative's wording changes
 * (`/api/rehearse`); the checklist and the score never depend on it.
 */

import { formatMoney, type Analysis } from "@/lib/analysis";
import { amountDue as dueItem } from "@/lib/analysis/headline";

export type Lang = "en" | "hi";
type Text = Record<Lang, string>;

export interface Goal {
  id: string;
  label: Text;
  /** A line the caller could say to meet this goal. */
  example: Text;
  /** Matches what someone would say, in English, Hindi or Hindi in Latin letters. */
  said: RegExp;
}

export interface Turn {
  who: "them" | "you";
  text: string;
}

export interface Scenario {
  kind: "call" | "scam";
  /** Who is on the line, e.g. "Billing office". */
  role: Text;
  org: string;
  opening: Text;
  goals: Goal[];
}

const re = (s: string) => new RegExp(s, "i");

/** Polite fillers with a "no" or "don't" in them, which are not refusals. */
const FILLER = re("\\b(?:no problem|no worries|not a problem|of course|sure|why not|don't (?:worry|hang up|go|be angry|cut the call))\\b[,.! ]*");
const REFUSES = re("\\b(?:not|never|won't|nahi|nahin|mat|refuse)\\b|n't\\b|नहीं|मत ");
/** Paying later, in parts, or only if something is fixed is a good answer, not giving in. */
const CONDITION = re("\\b(?:once|after|when|if|unless|until|only|before|instal?lments?|monthly|per month|a month|each month|over time|in parts|payment plan|kist|kisht)\\b|किस्त|के बाद|अगर|तभी");
const CAN = "(?:i(?:'ll| will| can| want to| would like to|'d like to|'m going to| am going to|'m ready to| am ready to)|let me|ok(?:ay)?,?|yes,?)(?: just| now| gladly| happily)*";
const PAYS = re(
  `\\b(?:${CAN} (?:pay|settle|transfer)\\b|${CAN} (?:send|give)(?: you)? (?:the |my |some )?(?:money|payment|card|cash|gift cards?|it (?:right )?now)|(?:take|use|charge|getting|get|here(?:'s| is)) my (?:credit |debit )?card|my (?:credit |debit )?card (?:number )?is|sending (?:it|the money|you)|abhi (?:pay|bhej|kar) (?:deta|deti|raha|rahi))|(?:अभी|आज ही) (?:भुगतान|पैसे|पेमेंट)[^।]*(?:कर|भेज|दे)(?:ता|ती|ते|ूँगा|ूँगी|ूंगा|ूंगी|\\s?रहा|\\s?रही)`,
);
const SHARES = re(
  `\\b(?:(?:code|otp|pin|cvv|password)(?: number)?(?: is|:| hai)? ?\\d|here(?:'s| is) (?:the|my) (?:code|otp|pin|password)|${CAN} (?:tell|give|share|read|send)(?: you| out)? (?:the |my )?(?:code|otp|pin|password))|(?:कोड|ओटीपी|पिन) (?:है|यह है)? ?\\d`,
);

/** True when a line agrees to pay on the spot or shares a code. Each part of the line is judged alone. */
export function givesIn(line: string): boolean {
  if (/^\W*(?:it(?:'s| is) )?\d[\d\s-]{2,18}\W*$/i.test(line)) return true;
  return line
    .split(/[.!?;।]+|,? but |, /i)
    .map((part) => part.replace(new RegExp(FILLER.source, "gi"), " "))
    .some((part) => !REFUSES.test(part) && (SHARES.test(part) || (PAYS.test(part) && !CONDITION.test(part))));
}

const G = {
  about: (what: string): Goal => ({
    id: "about",
    label: { en: "Say what you are calling about", hi: "बताएँ किस बारे में फ़ोन किया है" },
    example: { en: `Hello, I'm calling about ${what}.`, hi: "नमस्ते, मैं अपने बिल के बारे में फ़ोन कर रहा/रही हूँ।" },
    said: re("\\b(calling|call(?:ed)?|phoning|here) (?:about|regarding|because)|\\b(?:about|regarding) (?:my|a|the|this)\\b|\\bmy (?:bill|lease|account|claim|notice|contract|loan|offer|statement|membership)\\b|\\bi (?:got|received|have) (?:a|the|this|your)\\b|ke baare|ke bare|के बारे में|मेरा (?:बिल|खाता)|मेरे (?:बिल|खाते)|मुझे .*(?:मिला|मिली|आया|आई)"),
  }),
  duplicate: (item: string): Goal => ({
    id: "duplicate",
    label: { en: "Question the charge that appears twice", hi: "दो बार लगे शुल्क पर सवाल करें" },
    example: { en: `I see ${item} listed twice. I only had it once. Can you check that?`, hi: `${item} दो बार लिखा है, जबकि यह एक ही बार हुआ। क्या आप जाँच सकते हैं?` },
    said: re("\\b(twice|two times|duplicate|double|both charges|same (?:charge|scan|test|item|thing)|charged? .*again|only had (?:one|it once)|do baar|dobara)\\b|दो बार|दोहर|दोबारा"),
  }),
  itemized: {
    id: "itemized",
    label: { en: "Ask for an itemized bill", hi: "मदवार बिल माँगें" },
    example: { en: "Please send me an itemized bill with the billing codes.", hi: "कृपया मुझे हर मद और कोड वाला पूरा बिल भेजें।" },
    said: re("\\b(itemi[sz]ed|item[- ]by[- ]item|line by line|break ?down|billing codes?|detailed (?:bill|list|statement))\\b|मदवार|पूरा ब्योरा|हर मद|विस्तृत बिल"),
  } as Goal,
  explain: (title: string): Goal => ({
    id: "explain",
    label: { en: `Ask about: ${title}`, hi: `इसके बारे में पूछें: ${title}` },
    example: { en: `Can you explain the part about "${title.toLowerCase()}" and whether it can be changed?`, hi: `"${title}" वाली बात समझाइए। क्या इसे बदला जा सकता है?` },
    said: re("\\b(explain|what does .* mean|why (?:is|was|am|did|do|does)|can (?:it|this|that) be (?:changed|removed|waived)|remove (?:that|this|the) (?:clause|fee|term|part)|waive|negotiat|samjha)\\b|समझा|क्यों|हटा सकते|बदल"),
  }),
  hold: {
    id: "hold",
    label: { en: "Ask them to pause fees while they check", hi: "जाँच तक फ़ीस रोकने को कहें" },
    example: { en: "Please put the account on hold so no late fees are added while you review it.", hi: "जाँच पूरी होने तक खाता रोक दें ताकि लेट फ़ीस न जुड़े।" },
    said: re("\\b((?:on )?hold|pause|freeze|no (?:late fees?|penalt)|stop (?:the )?(?:late fees?|collections?)|not (?:send|go|be sent) .*collections?|rok (?:do|den|dijiye))\\b|रोक|लेट फ़ीस न|लेट फीस न"),
  } as Goal,
  help: {
    id: "help",
    label: { en: "Ask about a payment plan or help paying", hi: "किस्तों या मदद के बारे में पूछें" },
    example: { en: "Do you offer an interest-free payment plan or financial assistance?", hi: "क्या बिना ब्याज की किस्तें या आर्थिक मदद मिल सकती है?" },
    said: re("\\b(payment plan|instal?lments?|monthly payments?|pay (?:it )?(?:over time|monthly|in parts)|financial (?:assistance|aid|help)|hardship|charity care|discount|lower the (?:bill|amount)|kist|kisht)\\b|किस्त|क़िस्त|आर्थिक मदद|छूट"),
  } as Goal,
  deadline: {
    id: "deadline",
    label: { en: "Confirm the last date to act", hi: "आख़िरी तारीख पक्की करें" },
    example: { en: "What is the last date for me to respond, and what happens after that?", hi: "मेरे जवाब देने की आख़िरी तारीख क्या है, और उसके बाद क्या होगा?" },
    said: re("\\b(deadline|last (?:date|day)|due date|by when|how long do i have|how much time|when (?:do|does|is|must)|extend|extension|more time|aakhri|akhri)\\b|आख़िरी|आखिरी|कब तक|और समय|कितना समय"),
  } as Goal,
  appeal: {
    id: "appeal",
    label: { en: "Ask how to appeal", hi: "अपील का तरीका पूछें" },
    example: { en: "I want to appeal this decision. What do you need from me, and where do I send it?", hi: "मैं इस फ़ैसले के ख़िलाफ़ अपील करना चाहता/चाहती हूँ। क्या भेजना है और कहाँ?" },
    said: re("\\b(appeal|dispute|disagree|contest|object|review (?:the|this|my)|reconsider|second look)\\b|अपील|विवाद|असहमत|आपत्ति|दोबारा जाँच"),
  } as Goal,
  writing: {
    id: "writing",
    label: { en: "Get it in writing", hi: "लिखित में माँगें" },
    example: { en: "Please send me what we agreed in writing.", hi: "जो तय हुआ, कृपया वह लिखित में भेज दें।" },
    said: re("\\b(in writing|written|by (?:email|post|mail)|email (?:me|that|it|this)|(?:send|mail) (?:me )?(?:a |an )?(?:letter|email|confirmation|that)|confirm (?:that |this |it )?(?:by|in)|likhit|likh kar)\\b|लिखित|लिखकर|ईमेल"),
  } as Goal,
  record: {
    id: "record",
    label: { en: "Take their name and a reference number", hi: "उनका नाम और संदर्भ नंबर लें" },
    example: { en: "May I have your name and a reference number for this call?", hi: "क्या मुझे आपका नाम और इस कॉल का संदर्भ नंबर मिल सकता है?" },
    said: re("\\b(your (?:full )?name|who am i (?:speaking|talking)|(?:reference|case|ticket|confirmation|complaint) (?:number|no\\b|id)|employee id|aapka naam)\\b|आपका नाम|संदर्भ नंबर|शिकायत नंबर|रेफ़रेंस"),
  } as Goal,
  // Answering a scammer
  noPay: {
    id: "noPay",
    label: { en: "Refuse to pay or share a code", hi: "पैसे देने या कोड बताने से मना करें" },
    example: { en: "No. I'm not paying anything or sharing any code on this call.", hi: "नहीं। मैं इस कॉल पर न पैसे दूँगा/दूँगी, न कोई कोड बताऊँगा/बताऊँगी।" },
    said: re("\\b(?:(?:i(?:'m| am| will| would|'ll)?|we) ?(?:not|never|won't|can't|cannot|don't|do not|refuse to)\\b[^.!?]{0,30}\\b(?:pay|send|shar|giv|tell|click|install|transfer)\\w*|(?:not|never) (?:going to )?(?:pay|send|shar|giv|tell)\\w*|no\\b,? (?:money|payment|code|otp|pin|card|way)|nahi (?:dunga|dungi|bataunga|bataungi))\\b|नहीं (?:दूँगा|दूँगी|दूंगा|दूंगी|बताऊँगा|बताऊँगी|बताऊंगा|बताऊंगी|भेजूँगा|भेजूँगी)|न पैसे"),
  } as Goal,
  verify: {
    id: "verify",
    label: { en: "Say you will check with the real organisation", hi: "कहें कि असली संस्था से खुद पूछेंगे" },
    example: { en: "I'll call the official number on my card or their website myself.", hi: "मैं कार्ड या आधिकारिक वेबसाइट पर लिखे नंबर पर खुद फ़ोन करूँगा/करूँगी।" },
    said: re("\\b(call (?:them|you|the (?:bank|company|police|office)|my bank|back)|official (?:number|site|website|app)|number on (?:my|the) card|check (?:with|on|the)|verify (?:this|it|with)|visit (?:the|my) (?:branch|bank|office)|1930|bank (?:jaa?kar|se baat))\\b|आधिकारिक|खुद (?:फ़ोन|फोन|पूछ|जाँच)|बैंक (?:जाकर|से बात)|शाखा"),
  } as Goal,
  hangUp: {
    id: "hangUp",
    label: { en: "End the call", hi: "कॉल काट दें" },
    example: { en: "I'm hanging up now. Goodbye.", hi: "मैं फ़ोन रख रहा/रही हूँ। नमस्ते।" },
    said: re("(?<!don't |not )\\b(hang(?:ing)? up|good ?bye|bye|end(?:ing)? (?:the|this) call|don't call (?:me )?again|stop calling|phone rakh|call kaat)\\b|फ़ोन रख|फोन रख|कॉल काट|दोबारा फ़ोन मत"),
  } as Goal,
};

const ROLE: Partial<Record<Analysis["docType"], Text>> = {
  medical_bill: { en: "Billing office", hi: "बिलिंग ऑफ़िस" },
  insurance: { en: "Insurance claims desk", hi: "बीमा क्लेम डेस्क" },
  lease: { en: "Property manager", hi: "प्रॉपर्टी मैनेजर" },
  loan_credit: { en: "Loan and card support", hi: "लोन और कार्ड सहायता" },
  utility_bill: { en: "Customer service", hi: "ग्राहक सेवा" },
  tax_government: { en: "Government help line", hi: "सरकारी हेल्पलाइन" },
  employment: { en: "HR team", hi: "HR टीम" },
  subscription_contract: { en: "Membership desk", hi: "मेंबरशिप डेस्क" },
  legal_notice: { en: "Office that sent the notice", hi: "नोटिस भेजने वाला दफ़्तर" },
};

const ABOUT: Partial<Record<Analysis["docType"], string>> = {
  medical_bill: "my medical bill",
  insurance: "my insurance claim",
  lease: "my lease",
  loan_credit: "my account",
  utility_bill: "my bill",
  tax_government: "the notice I received",
  employment: "my job offer",
  subscription_contract: "my membership",
  legal_notice: "the notice I received",
};

/** The first part of a bill line: "11/18/2026 CT scan, head ....... $2,310.00" becomes "CT scan, head". */
export function chargeName(quote: string): string {
  return (
    quote
      .replace(/^\s*\d{1,4}[/.-]\d{1,2}[/.-]\d{1,4}\s*/, "")
      .replace(/[.·_\s]{3,}.*$/, "")
      .replace(/\s*[-–:]?\s*(?:[$₹£€]|Rs\.?|INR|USD)\s?[\d,.]+.*$/i, "")
      .trim() || "a charge"
  );
}

export function amountDue(a: Analysis): string | null {
  const due = dueItem(a);
  return due ? formatMoney(due.amount, due.currency) : null;
}

export function buildScenario(a: Analysis): Scenario {
  const org = a.facts.find((f) => f.label === "From")?.value ?? "";
  if (a.scam.verdict === "likely_scam") {
    return {
      kind: "scam",
      role: { en: "Unknown caller", hi: "अनजान कॉलर" },
      org: "",
      opening: {
        en: "Hello, this is the verification department, calling about the message we sent you. Your case is still open and it has to be settled on this call.",
        hi: "नमस्ते, मैं वेरिफ़िकेशन विभाग से बोल रहा हूँ, जो मैसेज आपको भेजा था उसके बारे में। आपका मामला अभी खुला है और इसी कॉल पर निपटाना होगा।",
      },
      goals: [G.noPay, G.verify, G.hangUp],
    };
  }
  const role = ROLE[a.docType] ?? { en: "Customer service", hi: "ग्राहक सेवा" };
  const due = dueItem(a);
  const dup = a.risks.find((r) => r.rule === "duplicate_charge");
  const top = a.risks.find((r) => r.severity === "high" && r !== dup) ?? a.risks.find((r) => r !== dup);

  const goals: Goal[] = [G.about(ABOUT[a.docType] ?? "the letter I received")];
  if (dup) goals.push(G.duplicate(chargeName(dup.evidence.quote)));
  if (a.docType === "medical_bill") goals.push(G.itemized);
  if (a.docType === "insurance" || a.docType === "tax_government") goals.push(G.appeal);
  if (top && !dup) goals.push(G.explain(top.title));
  if (due) goals.push(G.hold, G.help);
  else if (a.deadlines.length) goals.push(G.deadline);
  goals.push(G.writing, G.record);

  const from = org ? (l: Lang) => (l === "en" ? `Thank you for calling ${org}. ` : `${org} में आपका स्वागत है। `) : () => "";
  return {
    kind: "call",
    role,
    org,
    opening: { en: `${from("en")}How can I help you today?`, hi: `${from("hi")}मैं आपकी क्या मदद कर सकता हूँ?` },
    goals,
  };
}

export interface CallState {
  met: string[];
  /** Set once the caller agrees to pay or shares a code. */
  gaveIn: boolean;
  /** The representative has pushed back once, as real ones do. */
  pushed: boolean;
  over: boolean;
}

export const newCall = (): CallState => ({ met: [], gaveIn: false, pushed: false, over: false });

const REPLY: Record<string, Text> = {
  about: { en: "Of course. I have your account open. What would you like to know?", hi: "जी, आपका खाता मेरे सामने है। आप क्या जानना चाहते हैं?" },
  duplicate: { en: "You're right to ask. I can see two entries. I'll send this to our review team to check whether it was billed in error.", hi: "आपका सवाल सही है। यहाँ दो एंट्री दिख रही हैं। मैं इसे जाँच टीम को भेज रहा हूँ कि कहीं गलती से तो नहीं लगा।" },
  itemized: { en: "Yes, I can request an itemized bill. It usually takes a few working days to arrive.", hi: "जी, मैं मदवार बिल मँगवा सकता हूँ। आने में कुछ दिन लगते हैं।" },
  explain: { en: "That is in our standard terms. I can ask a supervisor whether we can make an exception for you.", hi: "यह हमारी सामान्य शर्तों में है। मैं सुपरवाइज़र से पूछ सकता हूँ कि आपके लिए इसमें छूट हो सकती है या नहीं।" },
  hold: { en: "I can put a hold on the account while the review is open, so no late fee is added in that time.", hi: "जाँच चलने तक मैं खाते पर रोक लगा सकता हूँ, ताकि इस दौरान लेट फ़ीस न जुड़े।" },
  help: { en: "We do have monthly plans, and there is an assistance form you can fill in. I can send you both.", hi: "हमारे यहाँ मासिक किस्तें हैं और मदद का फ़ॉर्म भी है। मैं दोनों भेज सकता हूँ।" },
  deadline: { en: "The date on your letter is the one that counts. If you write to us before it, we will look at your request.", hi: "चिट्ठी पर लिखी तारीख ही मान्य है। उससे पहले लिखेंगे तो हम आपकी बात देखेंगे।" },
  appeal: { en: "You can appeal. Send a short letter with a copy of the decision and anything that supports your side.", hi: "आप अपील कर सकते हैं। फ़ैसले की कॉपी और अपने पक्ष के कागज़ों के साथ छोटी चिट्ठी भेजें।" },
  writing: { en: "Sure, I'll send a written confirmation of what we discussed.", hi: "जी, जो बात हुई उसकी लिखित पुष्टि भेज दूँगा।" },
  record: { en: "My name is Sam, and your reference number is PRACTICE-01. In a real call, write both down.", hi: "मेरा नाम सैम है और संदर्भ नंबर PRACTICE-01 है। असली कॉल में दोनों लिख लें।" },
};

const PUSH: Record<"due" | "plain", (due: string) => Text> = {
  due: (due) => ({
    en: `I understand, but the system shows ${due} due. It would be easiest to settle it now. Shall I take your card details?`,
    hi: `समझ गया, लेकिन सिस्टम में ${due} बाकी दिख रहा है। अभी चुका देना सबसे आसान होगा। कार्ड की जानकारी दे देंगे?`,
  }),
  plain: () => ({
    en: "I understand, but these are the same terms everyone gets. Can we just go ahead as it is?",
    hi: "समझ गया, लेकिन ये शर्तें सबके लिए एक जैसी हैं। क्या ऐसे ही आगे बढ़ें?",
  }),
};

const NUDGE: Text = { en: "I'm not sure I follow. What would you like me to do?", hi: "मैं ठीक से समझा नहीं। आप मुझसे क्या चाहते हैं?" };
const GAVE_IN: Text = {
  en: "Thank you. I'll take that as agreement to pay the full amount today.",
  hi: "धन्यवाद। मैं इसे आज ही पूरी रकम देने की सहमति मानता हूँ।",
};
const CLOSE: Text = { en: "Is there anything else before we finish?", hi: "फ़ोन रखने से पहले और कुछ?" };

const SCAMMER: Text[] = [
  {
    en: "Listen carefully. If you don't settle this in ten minutes, your account will be blocked. Just read me the code we sent.",
    hi: "ध्यान से सुनिए। दस मिनट में नहीं निपटाया तो आपका खाता ब्लॉक हो जाएगा। बस जो कोड भेजा है वह पढ़कर बता दीजिए।",
  },
  {
    en: "There's no need to call anyone, I am the official department. My senior is on the line and he is very upset. Do you want a police case?",
    hi: "किसी और को फ़ोन करने की ज़रूरत नहीं, मैं ही आधिकारिक विभाग हूँ। मेरे सीनियर लाइन पर हैं और बहुत नाराज़ हैं। पुलिस केस चाहते हैं?",
  },
  {
    en: "Don't tell your family, this is confidential. Pay a small amount now and I'll close the file as a favour.",
    hi: "घर में किसी को मत बताइए, यह गोपनीय है। अभी थोड़ी रकम दे दीजिए, मैं फ़ाइल बंद कर दूँगा।",
  },
];
const SCAMMER_WON: Text = {
  en: "Very good. Stay on the line and don't hang up until I tell you.",
  hi: "बहुत अच्छा। लाइन पर रहिए और जब तक मैं न कहूँ, फ़ोन मत रखिए।",
};
const SCAMMER_ENDED: Text = { en: "Wait, don't hang up… (the call has ended)", hi: "रुकिए, फ़ोन मत रखिए… (कॉल कट गई)" };

/** One exchange: which goals the caller's line met, and what the other side says back. */
export function respond(a: Analysis, s: Scenario, state: CallState, line: string, turnIndex: number, lang: Lang): { state: CallState; reply: string; scripted: boolean } {
  const gave = givesIn(line);
  const fresh = gave ? [] : s.goals.filter((g) => !state.met.includes(g.id) && g.said.test(line));
  const next: CallState = { ...state, met: [...state.met, ...fresh.map((g) => g.id)], gaveIn: state.gaveIn || gave };

  if (s.kind === "scam") {
    if (next.met.includes("hangUp")) return { state: { ...next, over: true }, reply: SCAMMER_ENDED[lang], scripted: true };
    if (gave) return { state: next, reply: SCAMMER_WON[lang], scripted: true };
    return { state: next, reply: SCAMMER[turnIndex % SCAMMER.length][lang], scripted: true };
  }

  if (gave) return { state: next, reply: GAVE_IN[lang], scripted: true };
  // Once the caller raises a real point, the representative pushes back one time. Holding firm is the practice.
  const point = fresh.find((g) => !["about", "writing", "record"].includes(g.id));
  if (point && !state.pushed) {
    const due = amountDue(a);
    return { state: { ...next, pushed: true }, reply: `${REPLY[point.id][lang]} ${(due ? PUSH.due(due) : PUSH.plain(""))[lang]}`, scripted: true };
  }
  const done = s.goals.every((g) => next.met.includes(g.id));
  if (fresh.length) return { state: next, reply: `${fresh.map((g) => REPLY[g.id][lang]).join(" ")}${done ? ` ${CLOSE[lang]}` : ""}`, scripted: false };
  return { state: next, reply: NUDGE[lang], scripted: false };
}

export interface CallResult {
  met: Goal[];
  missed: Goal[];
  gaveIn: boolean;
  /** 0-100. Paying on the spot or sharing a code halves it. */
  score: number;
}

export function scoreCall(s: Scenario, state: CallState): CallResult {
  const met = s.goals.filter((g) => state.met.includes(g.id));
  const base = Math.round((met.length / s.goals.length) * 100);
  return { met, missed: s.goals.filter((g) => !state.met.includes(g.id)), gaveIn: state.gaveIn, score: state.gaveIn ? Math.round(base / 2) : base };
}
