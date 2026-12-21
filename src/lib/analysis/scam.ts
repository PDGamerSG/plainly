import type { ScamAssessment, ScamSignal } from "./types";
import { evidenceFor, segmentAt, type Segment } from "./extract";
import { readsLikeScam } from "./wording";

/**
 * How a signal works in a scam. The hook is the story (a prize, a threat, a
 * relative in trouble). The ask is what the sender wants you to do. Genuine
 * messages often have one or the other. Scams need both, so a hook and an ask
 * together count for more than their sum.
 *
 * Polite scams avoid the classic words, so some signals describe the shape of the
 * story instead: a reason you cannot check who is writing, a fee before you get
 * something, money that has to pass through you. On their own these are ordinary,
 * so each one counts only next to the hook or ask it belongs with ("needs").
 */
type Role = "hook" | "ask" | "tone";

interface SignalRule {
  id: string;
  title: string;
  weight: number;
  pattern: RegExp;
  role: Role;
  /** Skip matches in advice such as "never share your PIN" or "we will not ask for". */
  skipAdvice?: boolean;
  /** Only counts when one of these signals is also present. */
  needs?: string[];
  /** Left out when one of these is present, because it says the same thing more exactly. */
  unless?: string[];
}

const MONEY = "(?:(?:[$₹£€]|Rs\\.?|INR|USD|GBP)\\s?\\d[\\d,.]{0,14}|\\b\\d[\\d,.]{0,12} ?(?:dollars|pounds|euros|rupees|quid|btc|usdt)\\b)";
const GIFT = "(?:gift|store|shopping|prepaid|steam|google play|itunes|apple|amazon)[ -]?(?:gift )?(?:cards?|vouchers?)(?![^.\\n]{0,40}\\b(?:birthday|christmas|wedding|leaving|anniversary|present)\\b)";
const TRADING = "(?:trad(?:e|es|ing)|invest(?:ing|ments?)?|crypto(?:currency)?|forex|bitcoin|gold)";
/** Asks that hand money, codes or access to the sender. */
const HANDS_OVER = ["personal_ask", "p2p_payment", "unusual_payment", "gift_card_codes", "bank_change", "upfront_fee", "overpayment", "move_money", "move_savings", "unseen_deposit", "pass_through", "read_code", "fake_check"];
const ANY_MONEY_ASK = ["money_ask", ...HANDS_OVER];
const SECRET =
  "(?:passwords?|passcodes?|(?:atm |upi |card |debit |mobile |m)?pins?|otps?|(?:one[- ]time|verification|security|login|sms|6[- ]digit|six[- ]digit) (?:code|password|passcode|pin)s?|cvv|card (?:number|details)|login details|(?:three|3) digits on the back|(?<!\\bour )bank(?:ing)? (?:details|login|password)|(?:seed|recovery|wallet) phrase|private key)";
const SMALL_FEE = "(?:registration|processing|clearance|release|advance|activation|notary|customs|admin(?:istration)?|insurance|transfer|courier|joining|verification|security|handling|refundable|tax)";

/**
 * Signals drawn from common scam playbooks: pressure, threats, unusual
 * payment rails, credential requests, and lookalike links.
 */
export const SIGNALS: SignalRule[] = [
  {
    id: "urgency",
    title: "Pressure to act fast",
    weight: 16,
    role: "tone",
    pattern: /\b(immediately|urgent(?:ly)?|act now|right away|within (?:the next )?(?:\d{1,2}|one|two|a few) (?:hours?|hrs?|minutes)|in the next \d{1,2} hours|today only|final (?:notice|warning)|last (?:chance|warning)|expires? today|before midnight|(?:pay|send|call|deposit|transfer|claim)[^.\n]{0,30} (?:today|tonight|now\b)|do not hang up|time[- ]sensitive|as soon as possible|only \d{1,3} (?:seats?|spots?|slots?|places?) left)\b/i,
  },
  {
    id: "account_threat",
    title: "Threat that your account will be closed or frozen",
    weight: 14,
    role: "hook",
    pattern: /\b(account (?:will be |has been |is )?(?:suspended|locked|closed|frozen|deactivated|blocked|restricted|limited|on hold)|(?:suspend|deactivate|block|close) your account|kyc (?:update|expired|pending|verification)|(?:pending|incomplete|expired) kyc|payment (?:has )?(?:failed|was declined|declined)|(?:could not|couldn['’]t|unable to) (?:take|process|collect) your payment|(?:update|confirm|verify) your (?:billing|payment) (?:details|information|method))\b/i,
  },
  {
    id: "legal_threat",
    title: "Threat of arrest, police or legal trouble",
    weight: 22,
    role: "hook",
    pattern: /\b(arrest(?:ed)?|warrant|police|deport(?:ation|ed)?|jail|prosecut(?:e|ion)|criminal (?:case|charges)|lawsuit will be filed|legal enforcement|missed (?:your )?(?:jury (?:duty|service)|court (?:date|hearing))|failure to appear|avoid being (?:picked up|detained|charged))\b/i,
  },
  {
    id: "unusual_payment",
    title: "Asks for gift cards, crypto or wire transfer",
    weight: 28,
    role: "ask",
    skipAdvice: true,
    pattern: new RegExp(
      String.raw`\b(?:(?:pay(?:ment|ing|able)?|paid|settle|donate|send|using|via|by|in|with|deposit|need|convert|(?:you|please|go|must|to) (?:to )?(?:buy|purchase|pick up|get))\b[^.\n]{0,60}\b(?:${GIFT}|bitcoin|btc|usdt|ethereum|crypto(?:currency)?|western union|moneygram)\b|wire (?:the |me |us )?(?:money|funds|transfer)\b|bitcoin atm\b|(?:gift ?card|voucher) codes?\b)`,
      "i",
    ),
  },
  {
    id: "gift_card_codes",
    title: "Wants the codes from gift cards",
    weight: 26,
    role: "ask",
    skipAdvice: true,
    pattern: /\b(?:(?:gift|steam|google play|itunes|apple|prepaid|amazon) (?:cards?|vouchers?)\b[^\n]{0,160}\b(?:scratch|codes?|photos? of|pictures? of)|(?:scratch|send|text|email|photos?|pictures?)\b[^\n]{0,60}\b(?:card codes?|codes? on the back|back of the cards?))\b/i,
  },
  {
    id: "credentials",
    title: "Asks for a password, PIN or one-time code",
    weight: 26,
    role: "ask",
    skipAdvice: true,
    pattern: new RegExp(
      `\\b(?:(?:share|send|tell|give|provide|enter|submit|confirm|verify|reply with|forward|read out|text|email|type|update|need|including|require)\\b[^.\\n]{0,60}?\\b${SECRET}|${SECRET}\\b[^.\\n]{0,25}\\b(?:ready|to (?:us|me|our|the (?:agent|officer)))|(?:sign|log) ?in with your[^.\\n]{0,40}\\bpassword|(?:confirm|verify) your (?:identity|account|payment|card|bank|details)(?: details)?)\\b`,
      "i",
    ),
  },
  {
    id: "secret_by_reply",
    title: "Wants a password or PIN sent back in a message",
    weight: 32,
    role: "ask",
    skipAdvice: true,
    pattern: /\b(?:reply|respond|write back|text back|email (?:us|me)|send (?:us|me)|message (?:us|me))\b[^.\n]{0,40}\b(?:passwords?|passcodes?|(?:upi |atm |card )?pins?\b(?! ?code)|cvv|otps?)\b|\b(?:passwords?|cvv|card number|digits on the back)\b[^.\n]{0,60}\bby (?:reply|return|text|email)\b/i,
  },
  {
    id: "pin_to_receive",
    title: "Says you must enter a PIN or scan a code to receive money",
    weight: 34,
    role: "ask",
    skipAdvice: true,
    pattern: /\b(?:(?:enter|put|type|give)\b[^.\n]{0,40}\bpin\b[^.\n]{0,80}\b(?:receive|credited|get (?:the |your )?money|refund)|scan\b[^.\n]{0,40}\b(?:qr|code)\b[^.\n]{0,40}\b(?:receive|credited|get (?:the |your )?(?:money|refund|payment))|accept (?:the |my |this )?(?:collect |payment )?request\b[^.\n]{0,60}\b(?:pin|receive|credited))\b/i,
  },
  {
    id: "personal_details",
    title: "Asks for identity documents or card details",
    weight: 22,
    role: "ask",
    skipAdvice: true,
    needs: ["prize", "refund_bait", "inheritance", "task_job", "easy_income", "account_threat", "legal_threat", "delivery_bait", "id_suspended", "fake_check", "recovery", "free_offer"],
    pattern: /\b(?:(?:send|provide|confirm|have ready|enter|share|reply with|submit|give|need)\b[^.\n]{0,90}\b(?:passport|national insurance number|social security number|ssn|aadhaar|pan card|debit card|credit card|card (?:number|details)|medicare (?:number|card|id)|insurance (?:number|id)|bank (?:details|account|you use)|full names?|date of birth))\b/i,
  },
  {
    id: "remote_access",
    title: "Asks you to install remote-access software",
    weight: 26,
    role: "ask",
    skipAdvice: true,
    pattern: /\b(anydesk|any desk|teamviewer|team viewer|rustdesk|quick ?support|remote (?:access|desktop)|screen ?shar(?:e|ing)|connect to your (?:computer|device|phone|screen|pc|laptop))\b/i,
  },
  {
    id: "app_file",
    title: "Asks you to install an app from outside the app store",
    weight: 34,
    role: "ask",
    skipAdvice: true,
    pattern: /\b[\w-]{1,60}\.apk\b|\b(?:install|download)\b[^.\n]{0,40}\b(?:attached (?:file|app)|apk)\b|\bapp\b[^.\n]{0,40}\bnot (?:available )?on (?:the )?(?:play|app) store\b/i,
  },
  {
    id: "move_money",
    title: "Asks you to move your money to a 'safe' account",
    weight: 40,
    role: "ask",
    skipAdvice: true,
    pattern: /\b(?:(?:move|transfer|moving|transferring|send|shift)\b[^.\n]{0,50}\b(?:safe|secure|protected|holding|government|rbi|supervision|verification) (?:bank )?account\b|transfer (?:all )?(?:your |the )?(?:savings|funds|balance|money)\b[^.\n]{0,30}\b(?:for verification|to verify|for safety|for investigation))/i,
  },
  {
    id: "prize",
    title: "Prize, lottery or too-good-to-be-true offer",
    weight: 24,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(you(?:'ve|’ve| have| are)? (?:won|been selected|the winner)|(?:number|email|name|ticket) (?:has |have )?(?:won|been selected)|lottery|jackpot|lucky (?:draw|winner)|claim your (?:prize|reward|gift|winnings)|free (?:gift|iphone|vacation|holiday)|cash prize|unclaimed (?:funds|prize)|(?:answer|complete|take)\b[^.\n]{0,40}\b(?:questions?|survey)\b[^\n]{0,80}\b(?:gift|reward|prize|free))\b/i,
  },
  {
    id: "inheritance",
    title: "Large sum from a stranger or a late relative",
    weight: 32,
    role: "hook",
    pattern: /\b(next of kin|(?:act|stand|sign|present you) as (?:the |his |her )?(?:\w+ )?(?:relative|kin|heir|beneficiary)|late (?:client|customer|husband)[^.\n]{0,80}\b(?:sum|fund|deposit|estate|leaving)|(?:sum|fund|inheritance|estate) of (?:us)?[$£€]?\s?\d[\d.,]{0,12}\s?(?:million|m\b|billion)|unclaimed (?:inheritance|estate)|same (?:surname|last name) (?:with|as) you|transfer (?:of )?the (?:fund|sum) (?:out|into))\b/i,
  },
  {
    id: "windfall",
    title: "A stranger offers you a large sum",
    weight: 24,
    role: "hook",
    pattern: /\b(?:(?:had|has|with|bears?|shares?) your (?:surname|last name|family name)|unclaimed (?:deposit|account|balance|policy)|share the (?:funds?|money|sum|proceeds)|(?:widow|dying|terminally ill|little time left)\b[^\n]{0,200}\b(?:donate|give away|entrust)\b[^\n]{0,60}\b(?:you|someone|somebody|a person)|(?:million|billion)\b[^\n]{0,120}\b(?:beneficiary|(?:\d{1,2} ?%|percent) (?:for|to|is yours)|on your behalf|your account))\b/i,
  },
  {
    id: "contact_stranger",
    title: "Asks you to write back to a stranger about money",
    weight: 16,
    role: "ask",
    needs: ["windfall"],
    pattern: /\b(?:(?:write|reply|respond|contact|email|message|call|get back) (?:back )?(?:to )?(?:me|us|him|her|my|this|with)|kindly (?:reply|respond))\b/i,
  },
  {
    id: "free_offer",
    title: "Something free, already approved for you",
    weight: 22,
    role: "hook",
    needs: ["personal_details", "credentials", "upfront_fee"],
    pattern: /\b(?:(?:at no|without any|no) (?:cost|charge) to you|at no cost|(?:doctor|gp|insurer|medicare) (?:has |have )?(?:already )?approved|free (?:\w+ )?(?:brace|pendant|device|equipment|test kit|trial kit)|yours (?:for )?free)\b/i,
  },
  {
    id: "refund_bait",
    title: "Refund, grant or payment you have to claim",
    weight: 26,
    role: "hook",
    skipAdvice: true,
    needs: ["web_link", "lookalike_link", "risky_tld", "short_link", "ip_link", "personal_details", "credentials", "remote_access", "upfront_fee", "unusual_payment"],
    pattern: /\b(?:(?:eligible|entitled|qualif(?:y|ies|ied)) (?:for|to)\b[^.\n]{0,60}\b(?:payment|refund|rebate|grant|support|compensation|scheme|relief)|(?:refund|rebate|grant|compensation|one-off payment|support payment|relief payment|cost of living payment|stimulus|tax credit|cashback)\b[^\n]{0,160}\b(?:claim|submit|apply|confirm|verify|click|tap|visit|here|link|update|complete)|(?:claim|collect|receive|release|accept) (?:your |the |a )?(?:\w+ ){0,2}(?:refund|rebate|grant|compensation|stimulus))\b/i,
  },
  {
    id: "generic_greeting",
    title: "Generic greeting instead of your name",
    weight: 6,
    role: "tone",
    pattern: /\b(dear (?:customer|user|valued (?:customer|member|client)|sir\/madam|sir or madam|account holder|beneficiary|friend))\b/i,
  },
  {
    id: "secrecy",
    title: "Asks you to keep it secret",
    weight: 16,
    role: "tone",
    // "Do not share this code with anyone" is advice, and is left out below.
    pattern: /\b((?:do not|don['’]?t|never) (?:tell|inform|discuss (?:this|it))\b(?! (?:them |anyone )?(?:your|the|any) (?:pin|otp|password|code|cvv))|in (?:strict )?confidence|stay between us|only (?:you and (?:i|me)|the two of us) know|(?:do not|don['’]?t) (?:copy|cc|loop) (?:in )?(?:anyone|others|anybody)|(?:do not|don['’]?t) share this (?:message|matter|offer|chat|information|with)|keep (?:this|it) (?:confidential|secret|private|quiet|between us)|between (?:you and me|us only))/i,
  },
  {
    id: "overpayment",
    title: "Overpayment or refund that needs sending back",
    weight: 22,
    role: "ask",
    pattern: /\b(refund (?:the )?(?:difference|excess)|send (?:back |me back )?(?:the )?(?:difference|extra|excess|balance|rest)|return the (?:extra|excess|difference)|sent (?:you )?(?:too much|extra)(?: money)?|sent (?:it |money |this )?(?:to you )?by mistake|(?:extra|additional|on top|overpaid|surplus)\b[^\n]{0,120}\b(?:forward|pass|send|give|hand|transfer) (?:that|it|this|the (?:rest|part|extra)|him|her|them)|(?:forward|pass|send|hand) (?:that|the (?:rest|other|extra)) (?:part |bit |amount )?(?:on )?to (?:the|him|her|my|them))\b/i,
  },
  {
    id: "fake_check",
    title: "Sends a cheque and asks you to pass money on",
    weight: 40,
    role: "ask",
    skipAdvice: true,
    pattern: /\b(?:deposit|cash)\b[^\n]{0,140}\b(?:keep|forward|send|wire|return|transfer)\b[^.\n]{0,60}\b(?:balance|remainder|rest|difference|remaining)\b|\b(?:check|cheque)\b[^.\n]{0,60}\b(?:to|and) (?:buy|purchase|pay (?:for|our))\b/i,
    needs: ["check_sent"],
  },
  {
    id: "upfront_fee",
    title: "Fee required before you receive money or a job",
    weight: 22,
    role: "ask",
    skipAdvice: true,
    pattern: new RegExp(
      `\\b(?:advance fee|security deposit (?:for|to) (?:the )?job|pay (?:a )?(?:small )?fee to (?:receive|claim|release)|${SMALL_FEE} (?:fee|charge|tax|deposit)s?\\b[^\\n]{0,90}\\b(?:refundable|to (?:receive|claim|release|reactivate|unlock|start|activate|confirm|process)|first\\b|before (?:we|the|your|any))|(?:pay|paying|paid|handle|send|settle|cover)\\b[^.\\n]{0,40}\\b${SMALL_FEE} (?:fee|charge|tax|deposit)|${MONEY}[^.\\n]{0,20}\\b(?:fully )?refundable|(?:once|until|after|when|as soon as|before)\\b[^.\\n]{0,40}\\b(?:fee|charge|tax|duty|deposit|bond|costs?)\\b[^.\\n]{0,30}\\b(?:paid|covered|settled|cleared|received)|(?:fee|charge|tax|duty|levy|commission|bond)s?\\b[^.\\n]{0,30}\\b(?:must|has to|have to|needs? to|should) be (?:paid|settled|covered|cleared|sent)|(?:instal?lments?|payments?|premiums?|fees?)\\b[^.\\n]{0,20}\\b(?:in advance|up ?front)|(?:only|just) (?:cover|pay)\\b[^\\n]{0,25}\\b(?:postage|shipping|delivery|handling)|(?:deposit|fee|payment|top[- ]?up)\\b[^.\\n]{0,40}\\b(?:is|are|will be|gets?) (?:returned|refunded|given back|paid back|added)|${SMALL_FEE} (?:fee|charge|tax|deposit)\\b[^.\\n]{0,20}${MONEY})\\b`,
      "i",
    ),
    needs: ["prize", "inheritance", "task_job", "investment_promise", "recovery", "account_threat", "loan_offer", "legal_threat", "refund_bait", "wrong_number", "delivery_bait", "pet_or_goods", "easy_income", "held", "cannot_check", "free_offer"],
  },
  {
    id: "loan_offer",
    title: "Instant loan with no checks",
    weight: 22,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(?:bad credit\b[^.\n]{0,30}\b(?:problem|ok(?:ay)?|welcome|accepted|fine)|(?:instant|guaranteed|pre-?approved|urgent)\b[^.\n]{0,25}\bloans?\b[^\n]{0,120}\b(?:no (?:credit check|cibil|documents?|income proof)|without (?:documents?|cibil|credit))|loan (?:is |has been )?approved\b[^\n]{0,120}\b(?<!\bno )(?:fee|charge|deposit))\b/i,
  },
  {
    id: "pet_or_goods",
    title: "Goods held until you pay an extra charge",
    weight: 18,
    role: "hook",
    pattern: /\b(?:puppy|puppies|kitten|parrot|crate|animal|vehicle|car|sofa|bike)\b[^\n]{0,160}\b(?:courier|shipping|airline|airport|agent|delivery|quarantine|army|crate)\b/i,
    needs: ["unusual_payment", "p2p_payment", "pin_to_receive", "overpayment"],
  },
  {
    id: "delivery_bait",
    title: "Package delivery problem with a fee or link",
    weight: 26,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(?:(?:package|parcel|shipment|delivery|item|order)\b[^.\n]{0,60}\b(?:could not be (?:delivered|sorted|processed|dispatched)|number is missing|couldn['’]?t be delivered|on hold|(?:is|are|been|being) held|(?:customs|clearance|release|handling) (?:fee|charge)|is pending|failed|undeliverable|address (?:is )?(?:incomplete|invalid|incorrect|wrong))|(?:tried|attempted|unable|failed) to deliver|missed (?:your )?(?:delivery|parcel|package)|(?:held|stopped|waiting) (?:at|by|in) customs|re-?delivery (?:fee|charge))\b/i,
    needs: ["web_link", "lookalike_link", "risky_tld", "short_link", "ip_link", "unusual_payment"],
  },
  {
    id: "toll_bait",
    title: "Unpaid toll or fine with a payment link",
    weight: 20,
    role: "hook",
    pattern: /\b(unpaid (?:toll|tolls|road toll|fine|parking (?:fine|ticket))|toll (?:balance|violation|invoice|notice|charge)s? (?:is |remains )?(?:outstanding|overdue|due|unpaid)|e-?z ?pass|sunpass|fastrak|txtag|peach pass|outstanding toll|fastag (?:blocked|recharge|kyc|suspended)|e-?challan|challan\b[^\n]{0,60}\b(?:pending|unpaid|pay))\b/i,
  },
  {
    id: "task_job",
    title: "Easy online job or tasks that pay too well",
    weight: 28,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(earn (?:up to |around |about )?(?:[$₹£€]|rs\.?)?\s?\d[\d,]{0,10}(?:\s?(?:-|to)\s?(?:[$₹£€]|rs\.?)?\s?\d[\d,]{0,10})?\s?(?:\/-)?\s?(?:per|a|every|\/|daily)\s?(?:day|hour|week|daily)?|work from home (?:and )?earn|(?:like|liking|rate|rating|review|reviewing|follow) (?:youtube |instagram |google |hotel |product )?(?:videos?|products?|hotels?|apps?|reviews?|channels?|pages?|posts?) (?:and|to) (?:earn|get)|(?:daily|same[- ]day) (?:salary|commission|pay(?:ment|out)?|wages?)|part[- ]time (?:job|work)\b[^\n]{0,60}\b(?:whatsapp|telegram|online|home|offer|opportunity)|paid (?:same day|daily)|complete (?:simple |easy |online )?tasks|(?:online|simple|easy) tasks\b[^\n]{0,60}\b(?:paid|earn|commission))/i,
  },
  {
    id: "wrong_number",
    title: "Friendly 'wrong number' opener from a stranger",
    weight: 14,
    role: "hook",
    pattern: /\b(is this [A-Z][a-z]+\?|sorry,? (?:wrong number|i (?:think i )?(?:have|got) the wrong number)|(?:saved|typed|dialled|dialed|texted|messaged|gave me) (?:down )?the wrong (?:number|person|contact)|you (?:seem|sound) (?:like a )?(?:kind|nice|friendly|lovely)|(?:would you like to|can we|let['’]s|could we) be friends|did we meet at|long time no see,? (?:how are you|remember me)|got your (?:number|contact) from)/i,
  },
  {
    id: "investment_promise",
    title: "Guaranteed or very high investment returns",
    weight: 34,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(guarantee[sd]? (?:\d{1,3}(?:\.\d{1,2})?(?:%|x) )?(?:daily |weekly |monthly )?(?:returns?|profits?|income)|guaranteed \d{1,3}(?:x|%)|double your (?:money|investment|savings|deposit)|risk[- ]free (?:returns?|investment|profits?)|turned (?:[$₹£€]|Rs\.?)?\s?\d[\d,]{1,12} into (?:[$₹£€]|Rs\.?)?\s?\d[\d,]{1,12}|made (?:me |us |over )?[$₹£€]\s?\d[\d,]{1,12} in (?:a|an|one|two|just|\d{1,2})\b|\d{1,3}(?:\.\d{1,2})?% (?:daily|weekly|monthly|profit|returns?) ?(?:returns?|profits?|in|per|a)\b|trading (?:signals|group|mentor)|vip (?:trading |investment )?(?:group|channel))\b/i,
  },
  {
    id: "deposit_to_invest",
    title: "Asks you to deposit into a trading app or group",
    weight: 18,
    role: "ask",
    skipAdvice: true,
    needs: ["investment_promise", "wrong_number", "invest_talk"],
    pattern: /\b(?:deposit (?:min(?:imum)?|just|only|to|as little|at least|[$₹£€])|(?:download|install) (?:the|our|my) (?:\w+ )?app|join (?:our|my|the)[^.\n]{0,30}(?:group|channel)|(?:invest|start|begin)(?: with)? (?:just|only|as little as|[$₹£€]))/i,
  },
  {
    id: "recovery",
    title: "Offers to recover money you lost",
    weight: 28,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(?:recover(?:y|ed)?|located|traced|retrieve)\b[^.\n]{0,50}\b(?:stolen|lost|scammed|frozen|your)\b[^.\n]{0,20}\b(?:crypto|funds|money|bitcoin|assets|wallet|investment)\b/i,
  },
  {
    id: "digital_arrest",
    title: "Officials threatening you over a video call or parcel",
    weight: 30,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(digital arrest|(?:second|another|duplicate) (?:card|pan|account|sim|passport) (?:was|has been|is) (?:issued|opened|used|registered)|(?:statement|interview|interrogation) (?:on|over|by) video|until the (?:case|investigation|inquiry) is (?:closed|over|complete)|(?:cbi|ed|ncb|narcotics|customs|cyber cell|trai|crime branch) (?:officer|official|department|case)|parcel (?:contains|containing|with) (?:drugs|illegal|contraband|passports)|money laundering case|(?:stay|remain) on (?:the |this )?(?:video )?(?:call|line)|your (?:aadhaar|sim|number) (?:is |has been |was )?(?:linked|used) (?:in|for|to) (?:a )?(?:crime|illegal))\b/i,
  },
  {
    id: "id_suspended",
    title: "Says your government ID or number is suspended",
    weight: 30,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(?:social security|national insurance|aadhaar|sim|passport|tax id|ssn|pan)(?: card| number| no\.?)? (?:has been |have been |is |will be |was )(?:suspended|blocked|deactivated|disconnected|compromised|frozen|cancelled)\b/i,
  },
  {
    id: "contact_shaming",
    title: "Threatens to message your contacts or share your photos",
    weight: 40,
    role: "hook",
    pattern: /\b((?:send|message|call|inform|tell|share (?:it )?with) (?:all |each of )?your (?:contacts|contact list|family|relatives|friends|colleagues|employer|office)|(?:morphed|obscene|nude|edited|intimate|private) (?:photos?|pictures?|images?|videos?)|(?:fraud|defaulter|chor|cheater) (?:poster|photo|message)s?|make you (?:viral|famous)|post (?:your )?(?:photo|picture) (?:on|in) (?:social media|whatsapp groups?|facebook)|(?:recorded|filmed) you (?:through|via|using|with|while)|(?:hacked|access to) your (?:webcam|camera|device))\b/i,
  },
  {
    id: "family_emergency",
    title: "Claims a relative has a new number or is in trouble",
    weight: 30,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(?:(?:mum|mom|mummy|mommy|dad|daddy|papa|gran|grandma|grandpa|nan|nana|aunt|uncle)\b[^\n]{0,100}\b(?:new (?:number|mobile number)|number (?:has )?changed|(?:lost|broke|broken|dropped|smashed|changed) (?:my )?(?:phone|mobile|number)|different (?:number|phone)|friend['’]?s phone)|(?:we|i) have (?:kidnapped )?your (?:daughter|son|child|wife|husband|brother|sister|mother|father)|(?:kidnapped|ransom)|your (?:daughter|son|grandson|granddaughter|child|husband|wife|brother|sister|nephew|niece)\b[^.\n]{0,80}\b(?:accident|arrested|jail|custody|hospital|bail|kidnapped|trouble)|\bi(?:['’]m| am| was| got| have been)? (?:\w+ )?(?:hit (?:a|an|some\w*|the)\b[^.\n]{0,20}\b(?:car|man|woman|person|cyclist|child)|crashed|arrested|in (?:jail|custody|a cell|trouble with the police))|(?:it['’]?s me|this is your (?:grandson|granddaughter|son|daughter|nephew|niece))\b[^\n]{0,120}\b(?:accident|arrested|jail|bail|trouble|stranded))\b/i,
  },
  {
    id: "p2p_payment",
    title: "Asks you to send money straight away to a person",
    weight: 20,
    role: "ask",
    skipAdvice: true,
    needs: ["family_emergency", "contact_shaming", "digital_arrest", "legal_threat", "prize", "inheritance", "task_job", "wrong_number", "pet_or_goods", "fake_check", "boss", "id_suspended", "check_sent", "investment_promise", "account_threat", "cannot_check", "outside_platform"],
    pattern: new RegExp(
      `\\b(?:(?:send|transfer|lend|wire|borrow|need)\\b[^.\\n]{0,50}(?:${MONEY}|\\b\\d{3,6}\\b(?! ?(?:am|pm|digit|items?|people))|\\b(?:the )?(?:money|bail|ransom|cash)\\b)|(?:via|by|on|through|using|with|to this|to the) (?:zelle|venmo|cash ?app|paypal friends|upi(?: id)?|google pay|gpay|phonepe|paytm|bank transfer)|zelle|venmo|cash ?app)`,
      "i",
    ),
  },
  {
    id: "check_sent",
    title: "Sends you a cheque before you have done anything",
    weight: 14,
    role: "hook",
    pattern: /\b(?:cashier['’]?s|certified|bank|company) (?:check|cheque)\b[^\n]{0,160}\bdeposit\b|\b(?:mail|send|courier|post)\b[^.\n]{0,30}\byou\b[^.\n]{0,20}\b(?:check|cheque)\b/i,
    needs: ["fake_check", "overpayment"],
  },
  {
    id: "boss",
    title: "Someone senior asking for a quiet favour",
    weight: 14,
    role: "hook",
    pattern: /\b(?:are you (?:available|free|at your desk|in the office|busy)|i(?:['’]m| am) (?:in|stuck in|going into) a (?:\w+ )?(?:meeting|conference)|can['’]?t (?:talk|take calls)|need (?:a|you to do me a) (?:quick )?(?:favou?r|task))\b/i,
    needs: ["unusual_payment", "gift_card_codes", "bank_change"],
  },
  {
    id: "bank_change",
    title: "Asks to change the bank account that money is paid into",
    weight: 30,
    role: "ask",
    skipAdvice: true,
    pattern: /\b(?:(?:changed|switched|updated|new|different) (?:our |my |the |its |their )?(?:banks?|bank(?:ing)? (?:account|details|information)|account details)\b[^\n]{0,200}\b(?:direct deposit|payroll|salary|payments?|invoices?|remit|transfer)|(?:direct deposit|payroll|salary|payments?|invoices?|remittance)\b[^\n]{0,120}\b(?:(?<!\byour )new (?:bank )?account|new bank(?:ing)? details|changed (?:our|my) bank)|(?:bank(?:ing)?|account|payment) details (?:have|has) (?!not|never)(?:\w+ )?(?:changed|been (?:changed|updated))|(?:account|details)\b[^.\n]{0,40}\binstead of the (?:usual|old|previous|normal)|no longer use (?:the|our) (?:old|usual|previous) account)\b/i,
  },
  {
    id: "surprise_charge",
    title: "Tells you about a charge you did not make",
    weight: 24,
    role: "hook",
    pattern: /\b(?:(?:auto[- ]?(?:debit(?:ed)?|renew(?:ed|al)?)|renew(?:ed|al|ing)|subscription|order|invoice|purchase|plan|membership)\b[^\n]{0,200}(?:charged|debited|amount|total|paid|placed|confirmed|processed|[$₹£€])|(?:charged|debited)\b[^\n]{0,80}\b(?:order|subscription|purchase|renewal))/i,
    needs: ["callback"],
  },
  {
    id: "callback",
    title: "Gives its own phone number to dispute a charge",
    weight: 24,
    role: "ask",
    skipAdvice: true,
    pattern:
      /\b(?:(?:did ?n[o'’]?t|did not|have ?n[o'’]?t|not) (?:you|authori[sz]ed?|make|made|place|placed|request|requested|recogni[sz]e|order|ordered|done by you)|(?:cancel\w{0,6}|refund|dispute|stop)\b[^\n]{0,40}\b(?:refund|cancel|charge)|unauthori[sz]ed)\b[^\n]{0,140}\b(?:call|dial|contact|phone|ring|speak)\b[^\n]{0,70}(?:\[PHONE\]|\+?\b1?[ -]?8\d\d[ -]\d{3}[ -]?\d{4}|\b0\d{3}[ -]?\d{3}[ -]?\d{3,4})|\b(?:call|dial|ring|phone)\b[^.\n]{0,60}\b(?:your (?:computer|laptop|pc|screen)|guide you|connect to you)\b/i,
  },
  {
    id: "service_cut",
    title: "Says your power or phone will be cut off within hours",
    weight: 28,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(?:electricity|power|gas|water|internet|sim|connection|supply|meter)\b[^.\n]{0,60}\b(?:disconnect(?:ed)?|cut(?: off)?|switched off|stopped|deactivated|terminated|blocked)\b[^.\n]{0,40}\b(?:today|tonight|at \d{1,2}(?:[.:]\d{2})? ?[ap]\.?m|in \d{1,2} (?:minutes|hours)|within \d{1,2} (?:minutes|hours|hrs))/i,
  },
  {
    id: "call_officer",
    title: "Tells you to ring a personal number instead of the company",
    weight: 18,
    role: "ask",
    skipAdvice: true,
    needs: ["service_cut", "account_threat", "id_suspended", "legal_threat", "digital_arrest", "tech_support", "prize"],
    pattern: /\b(?:(?:call|contact|dial|ring|whatsapp|speak to|reach)\b[^\n]{0,40}\b(?:officer|executive|technician|engineer|agent|manager|support|immediately|lineman)\b[^\n]{0,40}(?:\[PHONE\]|\+\d[\d ]{8,14}|\b\d{10}\b|\bon (?:the |this |his |her )?(?:number|mobile)\b)|press (?:1|one)\b|call (?:support|us|back|the number)\b)/i,
  },
  {
    id: "tech_support",
    title: "Says your computer or phone is infected",
    weight: 24,
    role: "hook",
    skipAdvice: true,
    pattern: /\b(?:(?:computer|pc|device|phone|laptop|system|windows)\b[^.\n]{0,40}\b(?:expired|lapsed|infected|hacked|hackers?|malware|compromised|at risk|locked|virus(?:es)?|sending (?:out )?(?:errors?|warnings?|spam))|virus(?:es)? (?:detected|found)|(?:microsoft|windows|apple|norton|mcafee) (?:security |support |defender )?(?:alert|warning|technician))\b/i,
  },
  {
    id: "off_platform",
    title: "Moves the conversation to WhatsApp or Telegram",
    weight: 16,
    role: "ask",
    skipAdvice: true,
    needs: ["task_job", "easy_income", "prize", "investment_promise", "invest_talk", "wrong_number", "recovery", "inheritance", "loan_offer", "digital_arrest"],
    pattern: /\b(?:(?:contact|message|text|add|chat|talk|reach|reply|join|connect|write|click|ping|dm|hr|send|share|guide|show|teach|help|find|move|continue)\b[^\n]{0,60}\b(?:whatsapp|telegram|signal app|wechat|line app)|(?:whatsapp|telegram)(?: only| number| id| me| us)?\s?[:@+]|(?:whatsapp|telegram) (?:only|me|us|our|at|on|to))/i,
  },
  {
    id: "solicitation",
    title: "An advert or offer made to look like a bill",
    weight: 30,
    role: "hook",
    pattern: /\b(?:(?:no|not under any) obligation to pay\b[^.\n]{0,60}\bunless you accept|this is (?:a solicitation|not a bill[^.\n]{0,30}solicitation)|solicitation for the order of goods)\b/i,
  },
  {
    id: "reply_to_activate",
    title: "Asks you to reply so a blocked link starts working",
    weight: 22,
    role: "ask",
    pattern: /\breply (?:with )?["'(]?(?:y|yes|1)\b["')]?[^\n]{0,80}\b(?:activate|enable|open|click|reopen) (?:the |this |it\b)?(?:link|message)?|copy (?:the |this )?link into your browser\b/i,
  },
  {
    id: "bank_impersonation",
    title: "Claims to be your bank's fraud team",
    weight: 14,
    role: "hook",
    pattern: /\b((?:bank|card) fraud (?:alert|department|team)|fraud (?:alert|department|team)|did you (?:attempt|authori[sz]e|make) (?:a |this )?(?:purchase|transaction|payment)|reply (?:yes|y) or (?:no|n)|new (?:payee|device)\b[^.\n]{0,40}\b(?:added|registered|signed in)|suspicious (?:transaction|activity|payment) (?:on|in|from) your (?:account|card))\b/i,
  },
  {
    id: "cannot_check",
    title: "Explains why you cannot call, meet or check first",
    weight: 20,
    role: "hook",
    needs: ANY_MONEY_ASK,
    pattern: new RegExp(
      String.raw`\b(?:(?:can(?:no|['’]?)t|can not|unable to|not able to) (?:\w+ ){0,3}(?:talk|speak|call|phone|meet|show (?:it|you)|pick up|answer|access my|use my|log ?in|get into my)` +
        String.raw`|(?:phones?|phone lines?|mobile|microphone|mic|camera|sim)\b[^.\n]{0,30}\b(?:broken?|broke|not working|down|being repaired|fell|smashed|lost|stolen|died|dead|cracked|damaged|water)` +
        String.raw`|(?:temporary|friend['’]?s|borrowed) (?:number|phone)|(?:this is|it['’]?s|saved?|use) my new (?:number|mobile)` +
        String.raw`|(?:['’]m|am|is|are|currently|working|living|stuck|stranded|deployed|relocated|moved|posted) (?:\w+ ){0,3}(?:abroad|overseas|offshore|out of (?:the )?(?:country|town)|at sea|on (?:a|an) (?:\w+ )?(?:ship|rig|mission|vessel))` +
        String.raw`|(?:reply|respond|write|contact (?:me|us)|reach (?:me|us)) (?:\w+ ){0,4}(?:only|email only)|only (?:reply|respond|by|via|through) (?:to )?(?:this )?(?:email|text|message|chat)` +
        String.raw`|(?:do(?:n['’]?t| not)|no) need to (?:see|view|inspect|meet)|without (?:a )?(?:viewing|seeing it)|(?:do(?:n['’]?t| not)) meet|(?:no|never do|(?:do|can)(?:n['’]t| not) (?:do|offer|arrange)) (?:\w+ )?viewings?|(?:email|text|message|chat|whatsapp) only` +
        String.raw`|my (?:bank )?(?:cards?|account|bank app)\b[^.\n]{0,20}\b(?:(?:do(?:es)?n['’]?t|do(?:es)? not|won['’]t|not) work(?:ing)?|blocked|frozen)` +
        String.raw`|(?:bank|account)\b[^.\n]{0,30}\b(?:under (?:audit|review|maintenance)|(?:being|is) (?:audited|reviewed|upgraded)))\b`,
      "i",
    ),
  },
  {
    id: "personal_ask",
    title: "Asks you to send money to someone personally",
    weight: 22,
    role: "ask",
    skipAdvice: true,
    needs: ["cannot_check", "held", "coaching", "family_emergency"],
    pattern: new RegExp(
      `\\b(?:(?:could|can|would|will|please|kindly|need|want|help)\\b[^.\\n]{0,30}\\b(?:send|transfer|lend|loan|wire|cover)\\b[^.\\n]{0,40}(?:${MONEY}|\\b(?:money|funds|cash|the (?:rest|bill|amount|payment))\\b)|(?:send|lend|loan|wire) me\\b[^.\\n]{0,40}(?:${MONEY}|\\bmoney\\b)|(?:they|he|she|i|(?:the|my|a) (?:lawyer|solicitor|doctor|hospital|clinic|police|court|agent|officer|garage|embassy|hotel))(?: \\w+)? (?:need|want|ask|demand)s?(?:ing)?\\b[^.\\n]{0,20}${MONEY}|and want ${MONEY}|(?:pay|settle|cover|buy|sort)\\b[^.\\n]{0,40}\\b(?:for me|on my behalf)\\b)`,
      "i",
    ),
  },
  {
    id: "pay_back",
    title: "Promises to pay you back soon",
    weight: 12,
    role: "tone",
    needs: ["personal_ask", "unusual_payment", "gift_card_codes"],
    pattern: /\b(?:(?:pay|give|send|transfer) (?:it|you|that|this|every\w{1,5})(?: all)? back|(?:be|get|you['’]?re|are) (?:paid back|reimbursed|refunded)|reimburse you|repay you)\b/i,
  },
  {
    id: "coaching",
    title: "Tells you what to say, or who not to tell",
    weight: 28,
    role: "hook",
    needs: ANY_MONEY_ASK,
    pattern:
      /\b(?:tell (?:the|your|any) (?:bank|cashier|teller|staff|branch|clerk|shop)\b[^.\n]{0,40}\b(?:it|that|you|this|for)|if (?:the (?:bank|cashier|teller|staff|shop)|anyone|anybody|staff|they) asks?\b(?! (?:you )?for\b)|(?:do not|don['’]?t|avoid) (?:discuss|mention|say|tell|inform|involve)\w{0,3}\b(?! (?:anyone |them )?(?:your|the) (?:pin|otp|password|code))[^.\n]{0,40}\b(?:bank|staff|cashier|branch|anyone|family|mum|mom|dad|parents|police|husband|wife|teller|colleagues|others))\b/i,
  },
  {
    id: "move_savings",
    title: "Asks you to move your savings to an account they set up",
    weight: 30,
    role: "ask",
    skipAdvice: true,
    needs: ["coaching", "bank_impersonation", "says_official", "digital_arrest", "legal_threat", "id_suspended"],
    pattern:
      /\b(?:(?:move|transfer|shift|withdraw|take out)\b[^.\n]{0,20}\b(?:balance|savings|funds|money|everything|cash)|(?:opened|set up|created|prepared) (?:a|an) (?:\w+ )?account (?:in your name|for you))\b/i,
  },
  {
    id: "says_official",
    title: "A caller who says they are from your bank or an authority",
    weight: 14,
    role: "hook",
    needs: ["move_savings", "move_money", "read_code", "remote_access", "unusual_payment", "pass_through", "coaching"],
    pattern: /\b(?:this is|i['’]?m|i am|my name is|calling|speaking|writing)\b[^.\n]{0,40}\b(?:from|with|at) (?:the |your )?[^.\n]{0,30}\b(?:bank|security|fraud|police|revenue|tax|customs|cyber|microsoft|government|court|support)\b/i,
  },
  {
    id: "held",
    title: "Money, goods or a person held until someone pays",
    weight: 24,
    role: "hook",
    needs: ANY_MONEY_ASK,
    pattern:
      /\b(?:(?:customs|immigration|airport|police|hospital|border|hotel|embassy|court|shipping|broker|airline)\b[^.\n]{0,50}\b(?:hold(?:ing)?|detain\w{0,3}|refus\w{1,3}|seized|stopped|kept|won['’]?t (?:let|release|give))\b[^.\n]{0,20}\b(?:me|my|him|his|her|us|our)\b|(?:payment|transfer)\b[^.\n]{0,20}\b(?:pending|on hold|held|blocked)\b[^.\n]{0,20}\buntil you|(?:wages|salary|savings|funds|money|inheritance) (?:is|are) (?:stuck|tied up|locked)|before they (?:will )?(?:let|release|give|allow)|(?:let|release) (?:me|him|her|us|them|it|the \w+) (?:go|out|until|unless|once|when)|(?:funds?|money|winnings|profits?|account|consignment) (?:is|are|will be|can be|has been) (?:released|unlocked|held|frozen|on hold)|(?:release|unlock|withdraw) (?:your|the|my) (?:\w+ )?(?:funds?|money|winnings|profits?|balance|consignment))\b/i,
  },
  {
    id: "affection",
    title: "Plays on trust or affection",
    weight: 14,
    role: "hook",
    needs: ["cannot_check", "held", "invest_talk", "money_ask"],
    pattern: /\b(?:my (?:dear(?:est)?|love|darling|sweetheart|angel)|(?:only (?:one|person)|no one else|nobody else)\b[^.\n]{0,20}\b(?:trust|turn to|ask|rely)|(?:finally|soon) (?:meet|be together|be with you|see you in person)|(?:loved|love|enjoy(?:ed)?) our (?:chats|talks|conversations)|so want to (?:see|be with|meet|hold) you|make it up to you|i trust you|you can trust me)\b/i,
  },
  {
    id: "invest_talk",
    title: "A stranger who wants to show you how to invest",
    weight: 22,
    role: "hook",
    needs: ["wrong_number", "off_platform", "deposit_to_invest", "affection"],
    pattern: new RegExp(
      `\\b(?:(?:teach|taught|show|guid|help|introduc|learn|mentor)\\w{0,4}\\b[^.\\n]{0,50}\\b${TRADING}|${TRADING}\\b[^\\n]{0,80}\\b(?:changed my life|profits?|returns?|mentor|uncle|aunt|analyst|signals?|members|doubled|earn\\w{0,3}|made me|doing (?:very )?well))\\b`,
      "i",
    ),
  },
  {
    id: "easy_income",
    title: "Work with little effort and no checks",
    weight: 20,
    role: "hook",
    skipAdvice: true,
    needs: ["upfront_fee", "off_platform", "personal_details", "pass_through", "deposit_to_invest", "fake_check"],
    pattern:
      /\b(?:no (?:interview|experience|skills?|qualifications?)\b[^.\n]{0,20}\b(?:needed|required|necessary)|without (?:an |any )?(?:interview|experience)|\d{1,2}(?:\s?-\s?\d{1,2})? (?:minutes|mins|hours?) (?:a|per|each) day|payments? (?:agent|processor|assistant)|(?:payments?|money|funds) (?:in)?to your (?:own |personal )?(?:bank )?account|from (?:your )?(?:home|phone)\b[^\n]{0,80}\b(?:earn|paid|income|salary|commission))\b/i,
  },
  {
    id: "pass_through",
    title: "Wants money or parcels to pass through you",
    weight: 34,
    role: "ask",
    skipAdvice: true,
    pattern: new RegExp(
      `\\b(?:keep(?:ing)? (?:back )?(?:\\d{1,2} ?(?:%|percent)|${MONEY}|your (?:commission|share|cut))[^\\n]{0,120}\\b(?:rest|remainder|remaining|forward|send|transfer|buy|balance)|(?:receive|accept|collect)\\b[^.\\n]{0,60}\\b(?:payments?|funds|money|transfers|parcels|packages)\\b[^\\n]{0,120}\\b(?:you keep|commission|re-?ship|re-?label|forward (?:it|them)))\\b`,
      "i",
    ),
  },
  {
    id: "unseen_deposit",
    title: "Wants a deposit for something you have not seen",
    weight: 26,
    role: "ask",
    skipAdvice: true,
    needs: ["cannot_check"],
    pattern:
      /\b(?:deposit|first month|month['’]?s rent|holding fee|half (?:now|up front|upfront)|advance)\b[^\n]{0,140}\b(?:(?:post|mail|send|courier|ship|deliver)\b[^.\n]{0,30}\b(?:keys?|it|them|contract|item|to you)|(?:hold|reserve|secure|take)\b[^.\n]{0,20}\b(?:it|for you|the (?:\w+ )?(?:flat|place|room|apartment|house|car|property)))\b/i,
  },
  {
    id: "read_code",
    title: "Asks you to read out or pass on a code",
    weight: 28,
    role: "ask",
    skipAdvice: true,
    needs: ["code_by_mistake", "remote_access", "tech_support", "bank_impersonation", "says_official"],
    pattern: /\b(?:(?:read|give|send|tell|forward|text|pass|share)\b[^.\n]{0,25}\b(?:code|digits?|number)|(?:send|forward|pass|text|read|give) (?:it|them|those) (?:back |on |over |out )?to me|repeat (?:it|them|the (?:code|number|digits)))\b/i,
  },
  {
    id: "code_by_mistake",
    title: "Someone else's code is coming to your phone",
    weight: 26,
    role: "hook",
    needs: ["read_code", "credentials"],
    pattern: /\b(?:(?:code|sms|text)\b[^\n]{0,80}\b(?:by (?:mistake|accident)|accidentally|instead of (?:mine|my)|to your (?:number|phone))|(?:by (?:mistake|accident)|accidentally)\b[^\n]{0,80}\bcode|you(?:['’]ll| will| should) (?:get|receive|see) (?:a|an) (?:(?:\w+ )?(?:text|code|sms|message)\b[^.\n]{0,30}\b(?:numbers|digits|code)|(?:six|6|four|4|five|5)[- ]digit (?:number|code|pin)))\b/i,
  },
  {
    id: "open_banking",
    title: "Wants you to open your bank account while they watch",
    weight: 26,
    role: "ask",
    skipAdvice: true,
    needs: ["remote_access"],
    pattern: /\b(?:open|log ?in ?to|sign in ?to|go to|bring up|access) your (?:online |internet |mobile |net )?bank(?:ing)?\b/i,
  },
  {
    id: "outside_platform",
    title: "Asks you to pay outside the site you met on",
    weight: 20,
    role: "hook",
    skipAdvice: true,
    needs: ["p2p_payment", "unusual_payment", "unseen_deposit"],
    pattern: /\b(?:outside(?: of)?|off|without|avoid(?:ing)?) (?:the )?(?:platform|site|website|app|airbnb|booking\.com|ebay|(?:platform|site['’]?s|service|booking) fees?)\b/i,
  },
];

/**
 * Broad and weak on purpose. A request for money next to one of these is ordinary
 * life. Next to two or more it is the outline of a scam, whatever words it uses.
 * Only for short messages that give no independent way to check the sender.
 */
const OUTLINE: SignalRule[] = [
  {
    id: "money_ask",
    title: "Wants money from you",
    weight: 12,
    role: "ask",
    skipAdvice: true,
    needs: ["crisis", "easy_gain", "pay_first", "personal_route", "hard_to_reach", "stranger", "doorstep", "soft_pressure"],
    unless: HANDS_OVER,
    pattern: new RegExp(
      `\\b(?:send|wire|transfer|pays?|cover|settle|lend|deposit|hand|top up|needs?|wants?|charge is|drop it for)\\b[^.\\n]{0,50}(?:${MONEY}|\\b(?:money|cash|rent|fee|insurance|deposit|bail|funds|friends and family)\\b)|\\b(?:fee|cost|price|pack|kit|deposit|charge)s?\\b[^.\\n]{0,30}${MONEY}|\\b\\d{1,2} ?% (?:\\w+ )?(?:fee|commission|deposit)|\\bbank transfer to\\b|\\bwire (?:instructions|details)\\b|\\bhelp (?:me )?(?:out )?with (?:${MONEY}|\\d{3,6}\\b)|\\b(?:leave|do|let you have) (?:it|yours|them|this) for (?:${MONEY}|\\d{2,6}\\b)|\\b(?:has|have|needs?) to be paid\\b|\\bcash only\\b`,
      "i",
    ),
  },
  {
    id: "crisis",
    title: "A crisis that needs your money",
    weight: 10,
    role: "tone",
    needs: ANY_MONEY_ASK,
    unless: ["family_emergency", "held"],
    pattern: /\b(?:stolen|robbed|mugged|locked out|stranded|accident|in a fight|police station|at the station|custody|surgery|operation|visa|consulate|embassy|lawyer|bail|funeral|ticket home|fly (?:home|to you)|emergency)\b/i,
  },
  {
    id: "easy_gain",
    title: "Promises money or work you did not look for",
    weight: 10,
    role: "tone",
    needs: ANY_MONEY_ASK,
    unless: ["prize", "task_job", "easy_income", "refund_bait", "windfall", "inheritance", "investment_promise", "invest_talk", "loan_offer"],
    pattern: /\b(?:congratulations|grant|unclaimed|split (?:it|the)|equal(?:ly)? (?:share|split)|(?:saw|found|reviewed) your (?:cv|resume|profile)|(?:first|weekly|daily) (?:wage|pay|commission)|paid (?:each|every) (?:day|evening|week)|you have been (?:chosen|picked|approved)|bonus|profit|reward|half price|loophole|(?:they|banks?|providers?|advisers?) won['’]?t tell you|legal route|(?:buyer|investor) (?:is )?(?:ready|waiting|lined up)|(?:wipe|clear|erase|cut) (?:out )?your (?:debts?|loans?)|(?:most|many) (?:\w+ )?(?:families|members|clients|people|customers) (?:\w+ )?(?:earn|make|made|double))\b/i,
  },
  {
    id: "pay_first",
    title: "You pay first and get something later",
    weight: 10,
    role: "tone",
    needs: ANY_MONEY_ASK,
    unless: ["upfront_fee", "pay_back"],
    pattern: /\b(?:pays?\b[^.\n]{0,40}\bfirst|first to pay|once\b[^.\n]{0,40}\b(?:bought|paid|purchased|sent)|(?:earn|make|get) (?:this|it|that) back|(?:fee|commission) from the|first,? (?:pay|send|you)|before (?:we|i) (?:can )?(?:send|release|post|ship|start|deliver|book)|(?:have|get|receive) (?:it|this|that) back|return (?:it|this) (?:the|when|once|on|as)|(?:pending|blocked|on hold) until you|(?:it|that|this) will (?:release|unlock|activate))\b/i,
  },
  {
    id: "personal_route",
    title: "The money goes to a person, not a company",
    weight: 10,
    role: "tone",
    needs: ANY_MONEY_ASK,
    pattern: /\b(?:my (?:wife|husband|son|daughter|brother|sister|friend|cousin|partner|driver|courier|agent|assistant|colleague|personal)(?:['’]s)?(?: bank)? (?:account|will (?:collect|come|pick))|(?:my|the) delivery agent|(?:transfer|pay|send it|money) (?:it )?to my \w+|(?:her|his) name is on the account|a courier (?:can|will)|friends and family|cash only|no (?:paperwork|receipts?|invoice)|wallet (?:below|address)|(?:text|send|message) (?:you )?(?:the|my) (?:account|bank|payment)? ?details|text it over)\b/i,
  },
  {
    id: "hard_to_reach",
    title: "Hard to call back or check",
    weight: 10,
    role: "tone",
    needs: ANY_MONEY_ASK,
    unless: ["cannot_check", "coaching", "secrecy", "boss"],
    pattern: /\b(?:(?:do not|don['’]?t|please don['’]?t|no need to) (?:call|ring|phone)|travelling|traveling|(?:closed|away) (?:till|until)|(?:do not|don['’]?t) do (?:collection|viewings|calls)|no (?:collection|calls)|discre(?:et|tion)|quietly)\b/i,
  },
  {
    id: "stranger",
    title: "A stranger who found or was given your number",
    weight: 10,
    role: "tone",
    needs: ANY_MONEY_ASK,
    unless: ["wrong_number", "affection"],
    pattern: /\b(?:gave me (?:this|your) (?:number|contact|email)|(?:got|found) your (?:number|contact|email|profile)|you don['’]?t know me|(?:hello|hi|hey|my) dear|dear friend|gentleman|(?:good|kind) person)\b/i,
  },
  {
    id: "doorstep",
    title: "Turns up at your home without being asked",
    weight: 10,
    role: "tone",
    needs: ANY_MONEY_ASK,
    pattern: /\b(?:on your (?:road|street)|(?:job|driveway|roof|work(?:ing)?) nearby|left over from|for your neighbou?rs?|noticed (?:your|a (?:loose|cracked|broken))|(?:pop|come) in to (?:fit|check|test))\b/i,
  },
  {
    id: "soft_pressure",
    title: "Pushes you to decide quickly",
    weight: 8,
    role: "tone",
    needs: ANY_MONEY_ASK,
    unless: ["urgency"],
    pattern: /\b(?:today|tonight|right now|quickly|hurry|gets it|(?:lots|plenty|many) (?:of )?(?:people|others|interest)|hate to ask|all i have|please helpmust decide|if you (?:decide|sign|agree|buy)\b[^.\n]{0,20}\b(?:now|today|while)|while i['’]?m here|by tomorrow|before we leave|next few minutes|(?:few|other|more) people (?:are )?(?:asking|interested|waiting)|first to pay|(?:end of|this) (?:the day|afternoon|morning|evening)|before (?:\d|noon|lunch))\b/i,
  },
];

/** Points to a way of checking that the sender does not control. */
const CHECKABLE =
  /\b(?:number (?:on|in) (?:the back|your|our)|number you (?:already )?have|in the app|at (?:the|our|any|your local) (?:branch|desk|office|counter|surgery|shop|store|reception|school)|in (?:person|store|branch)|on our website|visit (?:us|the|your|our)|collect the (?:car|keys)|invoice (?:no|number|#|\d)|order (?:no|number|#|\d))\b/gi;

const SHORTENERS = /^(?:bit\.ly|tinyurl\.com|t\.co|rb\.gy|is\.gd|cutt\.ly|ow\.ly|shorturl\.at|tiny\.cc|goo\.su|t\.ly|rebrand\.ly|s\.id)$/i;
const RISKY_TLD = /\.(xyz|top|click|zip|mov|ru|tk|icu|live|buzz|gq|cf|ml|cam|rest|monster|sbs|cyou|quest|vip|cc|support|loan|win|bid|lol|cfd|club|pw|bond|lat)$/i;
const MISSPELT = /(paypa1|amaz0n|app1e|micros0ft|g00gle|netf1ix|faceb00k|rnicrosoft|whatsapp-)/i;
const IP_HOST = /^\d{1,3}(?:\.\d{1,3}){3}$/;

/** Words a real company rarely needs to join to its name with a hyphen, and imitators often do. */
const BAIT_WORDS = new Set(
  "secure security verify verification login signin logon update support alert alerts billing refund refunds rebate claim claims portal pay payment payments paybill tollpay invoice redelivery redeliver rebook reschedule unlock confirm kyc reward rewards prize helpdesk customs recovery restore renew renewal access account accounts gift bonus winner".split(" "),
);

/** Brands scammers put inside their own domains, with the official domains they really use. */
const BRANDS: Record<string, string[]> = {
  usps: ["usps.com"], fedex: ["fedex.com"], ups: ["ups.com"], dhl: ["dhl.com", "dhl.de", "dhl.co.uk"], indiapost: ["indiapost.gov.in"],
  royalmail: ["royalmail.com"], evri: ["evri.com"], hermes: ["hermes.com", "myhermes.co.uk"], dpd: ["dpd.co.uk", "dpd.com"], bluedart: ["bluedart.com"], delhivery: ["delhivery.com"],
  ezpass: ["e-zpassny.com", "ezpassnj.com", "ezpassva.com", "ezpassmd.com", "ezpassde.com", "ezpass.csc.paturnpike.com", "e-zpassiag.com"],
  sunpass: ["sunpass.com"], fastrak: ["bayareafastrak.org", "thetollroads.com"],
  paypal: ["paypal.com"], amazon: ["amazon.com", "amazon.in", "amazon.co.uk", "amazon.de"], netflix: ["netflix.com"], apple: ["apple.com"],
  microsoft: ["microsoft.com"], google: ["google.com"], whatsapp: ["whatsapp.com"], facebook: ["facebook.com"], instagram: ["instagram.com"],
  irs: ["irs.gov"], ssa: ["ssa.gov"], hmrc: ["hmrc.gov.uk", "gov.uk"], dvla: ["gov.uk"], medicare: ["medicare.gov"], uscis: ["uscis.gov"], incometax: ["incometax.gov.in"], epfo: ["epfindia.gov.in"], uidai: ["uidai.gov.in"], irctc: ["irctc.co.in"],
  chase: ["chase.com"], wellsfargo: ["wellsfargo.com"], bankofamerica: ["bankofamerica.com"], citibank: ["citibank.com", "citi.com"], barclays: ["barclays.co.uk", "barclays.com"], hsbc: ["hsbc.com", "hsbc.co.uk", "hsbc.co.in"], lloyds: ["lloydsbank.com", "lloydsbank.co.uk"], natwest: ["natwest.com"], santander: ["santander.co.uk", "santander.com"],
  sbi: ["sbi.co.in", "onlinesbi.sbi", "sbi.bank.in"], hdfc: ["hdfcbank.com", "hdfc.bank.in"], icici: ["icicibank.com", "icici.bank.in"],
  axis: ["axisbank.com", "axis.bank.in"], paytm: ["paytm.com"], phonepe: ["phonepe.com"], fastag: ["npci.org.in", "ihmcl.co.in"], parivahan: ["parivahan.gov.in"],
};
/** Brand names that are also ordinary words need a second clue in the domain. */
const ORDINARY_WORDS = new Set(["apple", "chase", "axis", "ups", "hermes", "delivery", "evri"]);

const hostOf = (url: string) => url.replace(/^(?:https?:\/\/)?(?:www\.)?/i, "").split(/[/?#:]/)[0].toLowerCase().replace(/\.$/, "");
const tokensOf = (host: string) => host.split(".").slice(0, -1).flatMap((label) => label.split("-")).filter(Boolean);
const isOfficial = (host: string) =>
  Object.values(BRANDS).some((ds) => ds.some((d) => host === d || host.endsWith(`.${d}`))) || /\.(?:gov|mil|edu|gov\.[a-z]{2}|gouv\.fr|nhs\.uk|ac\.[a-z]{2}|nic\.in)$/.test(host);

/** A domain that names a brand but is not one of that brand's real domains. */
function brandImpersonation(host: string): boolean {
  if (isOfficial(host)) return false;
  const tokens = tokensOf(host);
  const joined = host.split(".").slice(0, -1).map((l) => l.replace(/-/g, ""));
  return Object.keys(BRANDS).some((brand) => {
    const rest = (t: string) => t.slice(brand.length);
    const named = tokens.some((t) => t === brand || (t.startsWith(brand) && (brand.length >= 6 || BAIT_WORDS.has(rest(t))))) || (brand.length >= 6 && joined.some((l) => l.startsWith(brand)));
    return named && (!ORDINARY_WORDS.has(brand) || tokens.some((t) => BAIT_WORDS.has(t) || (t.startsWith(brand) && BAIT_WORDS.has(rest(t)))) || RISKY_TLD.test(host));
  });
}

/** "parcel-refund.com": bait words joined to something else with a hyphen. */
function baitDomain(host: string): boolean {
  return host.split(".").slice(0, -1).some((label) => {
    const parts = label.split("-");
    return parts.length >= 2 && parts.some((p) => BAIT_WORDS.has(p));
  });
}

const PLAIN_TLD =
  "com|net|org|info|biz|co|io|app|dev|gov|edu|uk|in|us|eu|de|fr|ie|ca|au|nz|sg|ae|online|site|shop|store|website|web|tech|cloud|link|page|help|bank|finance|money|delivery|services|agency|center|xyz|top|click|ru|tk|icu|live|buzz|gq|cf|ml|cam|rest|monster|sbs|cyou|quest|vip|cc|support|loan|win|bid|lol|cfd|club|today|life|world|pro|space|fun|work|team|group|digital|bond|lat|pw|me|to|tv|sh|mobi|email|ly|gd|gy|su|at|id|example";
/** Endings that are also English words need a path, a hyphen or a subdomain before they read as a link. */
const WORDY_TLD = /\.(?:in|us|at|id|help|live|top|click|link|page|support|win|rest|cam|money|delivery|services|center|bank|store|shop|site|web|cloud|online|vip|finance|loan|bid|quest|monster|app|club|today|life|world|pro|space|fun|work|team|group|digital|bond|me|to|tv|email|co|ie|de|ae|su)$/i;
const LINK_RE = new RegExp(
  `\\b(?:https?:\\/\\/|www\\.)[^\\s<>"')\\]]{1,2000}|(?<![\\w@.%+/-])(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\\.){1,5}(?:${PLAIN_TLD})\\b(?![\\w@-]|\\.\\w)(?:[/?#][^\\s<>"')\\]]{0,2000})?`,
  "gi",
);

export interface FoundLink {
  url: string;
  host: string;
  index: number;
}

/** The lowest score for each verdict. */
export const SCAM_THRESHOLDS = { likely_scam: 55, be_careful: 25 };

/** Links with or without "https://" in front. Phones open both. */
export function findLinks(text: string): FoundLink[] {
  const out: FoundLink[] = [];
  for (const m of text.matchAll(LINK_RE)) {
    const url = m[0].replace(/[.,;:!?]+$/, "");
    const host = hostOf(url);
    const explicit = /^(?:https?:|www\.)/i.test(url);
    if (!explicit && WORDY_TLD.test(host) && !/[/?#-]/.test(url) && host.split(".").length < 3) continue;
    out.push({ url, host, index: m.index });
    if (out.length >= 200) break;
  }
  return out;
}

const PROTECTS_SENTENCE =
  /\b(?:never|not|won['’]?t|don['’]?t|doesn['’]?t|no one|nobody|no (?:bank|staff|employee|official|officer|genuine|real|legitimate)[^.\n]{0,40}(?:will|would)?)(?: ever| going to| will)?(?: call(?: you)?(?: to| and)?| contact you(?: to)?| text you(?: to)?| email you(?: to)?)? (?:ever )?(?:ask|request|demand|require|need)/i;
const WARNING_SENTENCE = /\b(?:beware|be wary|be careful of|watch out|scammers?|fraudsters?|criminals|report(?:ed)? (?:it|scams?|any)|signs of (?:a )?(?:scam|fraud)|how to spot|avoid scams?)\b/i;
const NEGATED_VERB = /\b(?:never|do not|don['’]?t|please don['’]?t|should not|shouldn['’]?t|must not|cannot|can['’]?t|will not|won['’]?t|no|without|not|need not|(?<!\bto )avoid)\b(?!\s+(?:ignore|delay|worry|hang up|miss|hesitate|wait)\b)(?:\s+[\w'’/-]+){0,5}\s*$/i;

/**
 * Is this match part of safety advice? "Never share your OTP", "we will not ask
 * for your PIN" and "no fee is payable" describe the ask only to rule it out.
 */
function isAdvice(text: string, segs: Segment[], index: number): boolean {
  const seg = segmentAt(segs, index);
  if (!seg) return false;
  // Lines under 120 characters are one segment, so find the sentence inside it.
  const upTo = text.slice(seg.start, index);
  const cut = Math.max(...[...upTo.matchAll(/[.!?](?=\s)/g)].map((m) => m.index + 1), 0);
  const before = upTo.slice(cut);
  const sentenceEnd = text.slice(index, seg.end).search(/[.!?](?=\s|$)/);
  const sentence = before + text.slice(index, sentenceEnd === -1 ? seg.end : index + sentenceEnd);
  if (PROTECTS_SENTENCE.test(sentence) || WARNING_SENTENCE.test(sentence)) return true;
  // "If you do not pay in bitcoin" is a threat, not advice.
  return NEGATED_VERB.test(before) && !/\b(?:if|unless|failure|fail)\b/i.test(before);
}

/** "We don't meet at the office" is the opposite of a way to check. */
const isCheckable = (text: string) =>
  [...text.matchAll(CHECKABLE)].slice(0, 50).some((m) => !NEGATED_VERB.test(text.slice(Math.max(0, m.index - 60), m.index)));

/** A text that delivers a code: "482913 is your code". Its "do not share this" is about the code. */
const DELIVERS_CODE = /\b(?:otp|code|passcode|pin)\b[^.\n]{0,60}\b\d{4,8}\b|\b\d{4,8}\b[^.\n]{0,60}\b(?:otp|code|passcode)\b/i;

export function assessScam(text: string, segs: Segment[], opts: { isMessage: boolean }): ScamAssessment {
  const candidates: (ScamSignal & { role: Role; needs?: string[]; unless?: string[] })[] = [];
  const push = (id: string, title: string, weight: number, index: number, role: Role, needs?: string[], unless?: string[]) => {
    const seg = segmentAt(segs, index);
    if (!seg || candidates.some((s) => s.id === id)) return;
    candidates.push({ id, title, weight, role, needs, unless, evidence: evidenceFor(seg) });
  };

  for (const s of opts.isMessage && !isCheckable(text) ? [...SIGNALS, ...OUTLINE] : SIGNALS) {
    if (s.id === "secrecy" && DELIVERS_CODE.test(text)) continue;
    let tries = 0;
    for (const m of text.matchAll(new RegExp(s.pattern.source, s.pattern.flags.includes("g") ? s.pattern.flags : `${s.pattern.flags}g`))) {
      if (++tries > 25) break;
      // Test where the match ends as well as where it starts: "send money. We never ask for your PIN".
      if (s.skipAdvice && (isAdvice(text, segs, m.index) || (s.role === "ask" && isAdvice(text, segs, m.index + m[0].length - 1)))) continue;
      push(s.id, s.title, s.weight, m.index + (m[0].length - m[0].trimStart().length), s.role, s.needs, s.unless);
      break;
    }
  }

  for (const { host, index } of findLinks(text)) {
    if (IP_HOST.test(host)) push("ip_link", "Link points to a raw IP address", 24, index, "ask");
    else if (SHORTENERS.test(host)) push("short_link", "Shortened link hides the real destination", 14, index, "ask");
    else if (MISSPELT.test(host) || brandImpersonation(host)) push("lookalike_link", "Link imitates a known brand or uses words like 'secure' or 'verify'", 28, index, "ask");
    else if (!isOfficial(host) && baitDomain(host)) push("lookalike_link", "Link imitates a known brand or uses words like 'secure' or 'verify'", 22, index, "ask");
    if (RISKY_TLD.test(host)) push("risky_tld", "Link uses a domain ending often used in scams", 12, index, "ask");
    if (!isOfficial(host))
      push("web_link", "Sends you to a website that is not a known official one", 14, index, "ask", [
        "prize", "refund_bait", "delivery_bait", "toll_bait", "account_threat", "investment_promise", "id_suspended", "legal_threat", "task_job", "tech_support",
      ]);
  }
  for (const m of text.matchAll(/\[email\]@([a-z0-9.-]{1,255})/gi)) {
    const d = m[1].toLowerCase().replace(/\.$/, "");
    if (MISSPELT.test(d) || brandImpersonation(d) || baitDomain(d) || RISKY_TLD.test(d)) {
      push("lookalike_sender", "Sender address looks like an imitation", 22, m.index, "tone");
    } else if (/\b(gmail|yahoo|outlook|hotmail|proton)\./i.test(d) && /\b(bank|irs|tax|support|billing|security)\b/i.test(text)) {
      push("free_email_official", "Claims to be an official body but uses a free email account", 16, m.index, "tone");
    }
  }

  // Drop signals that only mean something next to another one. Repeat, because one can depend on the next.
  const supported = (list: typeof candidates) => {
    let kept = list;
    for (;;) {
      const ids = new Set(kept.map((s) => s.id));
      const next = kept.filter((s) => !s.needs || s.needs.some((n) => ids.has(n)));
      if (next.length === kept.length) return kept;
      kept = next;
    }
  };
  const first = supported(candidates);
  const kept = supported(first.filter((s) => !s.unless?.some((u) => first.some((o) => o.id === u))));

  let score = kept.reduce((a, s) => a + s.weight, 0);
  const strongest = (role: Role) => Math.max(0, ...kept.filter((s) => s.role === role).map((s) => s.weight));
  const urgent = kept.some((s) => s.id === "urgency" || s.id === "secrecy");
  const paired = strongest("ask") >= 14 && (strongest("hook") >= 14 || (urgent && strongest("ask") >= 26));
  if (paired) score += 15;
  if (kept.length >= 3) score += 10;
  // A long contract that mentions "password" once is not a scam, but one with a hook and an ask might be.
  if (!opts.isMessage) score *= paired ? 0.75 : 0.55;
  score = Math.max(0, Math.min(100, Math.round(score)));
  // Wording alone is weak evidence: it can ask for care, never call something a scam.
  const wording = opts.isMessage && score < SCAM_THRESHOLDS.be_careful ? readsLikeScam(text, segs) : undefined;
  if (wording) {
    score = SCAM_THRESHOLDS.be_careful + 5;
    kept.push({ id: "wording", title: "Reads like known scam messages", weight: 20, role: "tone", evidence: evidenceFor(wording) });
  }
  const verdict = score >= SCAM_THRESHOLDS.likely_scam ? "likely_scam" : score >= SCAM_THRESHOLDS.be_careful ? "be_careful" : "likely_safe";
  const signals: ScamSignal[] = kept.map(({ id, title, weight, evidence }) => ({ id, title, weight, evidence }));
  signals.sort((a, b) => b.weight - a.weight);
  return { score, verdict, signals };
}
