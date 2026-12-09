/**
 * Short step-by-step guides for the situations Plainly sees most. Written to
 * be safe general guidance, not legal advice, with links to official help.
 */

interface T {
  en: string;
  hi: string;
}

export interface Guide {
  id: string;
  region: "us" | "in" | "all";
  title: T;
  intro: T;
  steps: { title: T; detail: T }[];
  cta: { label: T; href: string };
}

export const GUIDES: Guide[] = [
  {
    id: "medical-bill",
    region: "us",
    title: { en: "Check and dispute a medical bill", hi: "अस्पताल के बिल की जाँच और आपत्ति" },
    intro: {
      en: "Many medical bills contain errors, and disputing works more often than people expect. Don't pay a large bill before these steps.",
      hi: "अस्पताल के कई बिलों में गलतियाँ होती हैं, और आपत्ति अक्सर काम करती है। बड़ा बिल भरने से पहले ये कदम उठाएँ।",
    },
    steps: [
      { title: { en: "Ask for an itemized bill", hi: "विस्तृत बिल माँगें" }, detail: { en: "It lists every service with its billing code, so duplicates and wrong charges show up.", hi: "इसमें हर सेवा उसके कोड के साथ लिखी होती है, जिससे दोहरे या गलत शुल्क दिख जाते हैं।" } },
      { title: { en: "Compare it with your insurance statement", hi: "बीमा विवरण से मिलान करें" }, detail: { en: "Your Explanation of Benefits says what you owe. An in-network provider shouldn't bill you more than that.", hi: "Explanation of Benefits बताता है कि आपको कितना देना है। नेटवर्क वाला अस्पताल उससे ज़्यादा नहीं माँग सकता।" } },
      { title: { en: "Ask about financial assistance", hi: "आर्थिक मदद के बारे में पूछें" }, detail: { en: "Nonprofit hospitals must have a financial assistance policy, and many give free or reduced care based on income.", hi: "गैर-लाभकारी अस्पतालों के पास आर्थिक मदद की नीति होती है; कई आय के आधार पर मुफ़्त या सस्ता इलाज देते हैं।" } },
      { title: { en: "Dispute in writing", hi: "लिखित में आपत्ति करें" }, detail: { en: "Name each charge you question, ask for a corrected bill, and ask that the account not go to collections while it's reviewed.", hi: "हर उस शुल्क का नाम लिखें जिस पर आपत्ति है, सुधरा बिल माँगें, और जाँच तक मामला कलेक्शन में न भेजने को कहें।" } },
      { title: { en: "Keep records", hi: "रिकॉर्ड रखें" }, detail: { en: "Note dates, names and reference numbers of every call, and keep copies of letters.", hi: "हर कॉल की तारीख, नाम और संदर्भ नंबर लिखें, और चिट्ठियों की कॉपी रखें।" } },
    ],
    cta: { label: { en: "Check a bill against an insurance statement", hi: "बिल का बीमा विवरण से मिलान करें" }, href: "/compare" },
  },
  {
    id: "debt-collector",
    region: "us",
    title: { en: "Respond to a debt collector", hi: "कर्ज़ वसूली करने वाले को जवाब" },
    intro: {
      en: "Collectors sometimes chase debts that are wrong, already paid or not yours. You have the right to ask them to prove it.",
      hi: "कई बार वसूली करने वाले गलत, पहले से चुकाए या किसी और के कर्ज़ के पीछे पड़ते हैं। आपको सबूत माँगने का अधिकार है।",
    },
    steps: [
      { title: { en: "Don't ignore it, and don't pay yet", hi: "नज़रअंदाज़ न करें, अभी भुगतान भी न करें" }, detail: { en: "Read the notice for the amount, the original creditor and the dispute deadline.", hi: "नोटिस में रकम, असली कर्ज़दाता और आपत्ति की आख़िरी तारीख देखें।" } },
      { title: { en: "Ask for validation within 30 days", hi: "30 दिन के भीतर सबूत माँगें" }, detail: { en: "In the US, if you dispute in writing within 30 days of the validation notice, the collector must pause and verify the debt.", hi: "अमेरिका में सत्यापन नोटिस के 30 दिन के भीतर लिखित आपत्ति करने पर वसूली रोककर कर्ज़ का सबूत देना होता है।" } },
      { title: { en: "Check how old the debt is", hi: "देखें कर्ज़ कितना पुराना है" }, detail: { en: "Very old debts may be past the time limit to sue. A small payment can sometimes restart that clock, so check first.", hi: "बहुत पुराने कर्ज़ पर मुकदमे की समय-सीमा निकल चुकी हो सकती है। छोटा भुगतान कभी-कभी यह समय फिर शुरू कर देता है, इसलिए पहले जाँचें।" } },
      { title: { en: "Never ignore court papers", hi: "अदालत के कागज़ कभी नज़रअंदाज़ न करें" }, detail: { en: "If you are sued, respond by the deadline even if you owe the money; otherwise the court can rule against you automatically.", hi: "मुकदमा हो तो तय तारीख तक जवाब दें, चाहे पैसा बकाया हो; वरना अदालत अपने-आप आपके ख़िलाफ़ फ़ैसला दे सकती है।" } },
      { title: { en: "Complain if they break the rules", hi: "नियम तोड़ें तो शिकायत करें" }, detail: { en: "Threats, harassment or calls at odd hours can be reported to the CFPB and your state attorney general.", hi: "धमकी, परेशान करना या बेवक्त फ़ोन की शिकायत CFPB और राज्य के अटॉर्नी जनरल से की जा सकती है।" } },
    ],
    cta: { label: { en: "Draft a debt validation letter", hi: "कर्ज़ का सबूत माँगने की चिट्ठी बनाएँ" }, href: "/app" },
  },
  {
    id: "cancel",
    region: "all",
    title: { en: "Cancel a subscription or auto-renewal", hi: "सब्सक्रिप्शन या ऑटो-रिन्यू रद्द करें" },
    intro: {
      en: "Contracts that renew themselves are designed to be forgotten. Find the window, cancel in writing, and keep proof.",
      hi: "अपने-आप रिन्यू होने वाले अनुबंध इसलिए बनाए जाते हैं कि लोग भूल जाएँ। समय-सीमा ढूँढें, लिखित में रद्द करें, और सबूत रखें।",
    },
    steps: [
      { title: { en: "Find the notice period", hi: "नोटिस की अवधि ढूँढें" }, detail: { en: "Look for “written notice”, “before the renewal date” or “free trial ends”. Plainly turns these into dates.", hi: "“लिखित नोटिस”, “रिन्यू से पहले” या “फ़्री ट्रायल ख़त्म” जैसे शब्द देखें। Plainly इन्हें तारीख में बदल देता है।" } },
      { title: { en: "Cancel the way the contract says", hi: "अनुबंध में लिखे तरीके से रद्द करें" }, detail: { en: "If it demands a letter, send one with tracking. Also cancel in the app or website if you can.", hi: "चिट्ठी माँगी हो तो ट्रैकिंग के साथ भेजें। हो सके तो ऐप या वेबसाइट से भी रद्द करें।" } },
      { title: { en: "Ask for written confirmation", hi: "लिखित पुष्टि माँगें" }, detail: { en: "Ask for the end date, the final amount and confirmation that no further charges will be made.", hi: "आख़िरी तारीख, अंतिम रकम और आगे कोई शुल्क न लगने की पुष्टि माँगें।" } },
      { title: { en: "Watch your statement", hi: "अपने बैंक स्टेटमेंट पर नज़र रखें" }, detail: { en: "If you're charged after cancelling, dispute it with your bank or card issuer and include your proof.", hi: "रद्द करने के बाद भी पैसा कटे तो सबूत के साथ बैंक या कार्ड कंपनी से आपत्ति करें।" } },
    ],
    cta: { label: { en: "Find the deadline in a contract", hi: "अनुबंध में आख़िरी तारीख ढूँढें" }, href: "/app?sample=gym-contract" },
  },
  {
    id: "paid-scammer",
    region: "all",
    title: { en: "If you already paid a scammer", hi: "अगर ठग को पैसे भेज चुके हैं" },
    intro: {
      en: "Speed matters most. Banks can sometimes stop or reverse a payment if you act within hours.",
      hi: "सबसे ज़रूरी है जल्दी करना। कुछ घंटों में कदम उठाने पर बैंक कभी-कभी पैसे रोक या लौटा सकते हैं।",
    },
    steps: [
      { title: { en: "Call your bank or card issuer now", hi: "अभी बैंक या कार्ड कंपनी को फ़ोन करें" }, detail: { en: "Use the number on your card or the bank's official app, and ask them to stop or reverse the payment.", hi: "कार्ड पर लिखे नंबर या बैंक के आधिकारिक ऐप से संपर्क करें, और भुगतान रोकने या लौटाने को कहें।" } },
      { title: { en: "In India, call 1930 immediately", hi: "भारत में तुरंत 1930 पर फ़ोन करें" }, detail: { en: "The national cyber fraud helpline can alert banks to freeze the money. Then file at cybercrime.gov.in.", hi: "राष्ट्रीय साइबर धोखाधड़ी हेल्पलाइन बैंकों को पैसा रोकने के लिए सूचित कर सकती है। फिर cybercrime.gov.in पर शिकायत दर्ज करें।" } },
      { title: { en: "In the US, report to the FTC", hi: "अमेरिका में FTC को रिपोर्ट करें" }, detail: { en: "Report at reportfraud.ftc.gov. If you shared personal details, use identitytheft.gov for a recovery plan.", hi: "reportfraud.ftc.gov पर रिपोर्ट करें। निजी जानकारी दे दी हो तो identitytheft.gov पर रिकवरी योजना देखें।" } },
      { title: { en: "Change passwords and lock accounts", hi: "पासवर्ड बदलें और खाते सुरक्षित करें" }, detail: { en: "Change passwords from a different device, turn on two-step login, and remove any remote-access app you installed.", hi: "दूसरे डिवाइस से पासवर्ड बदलें, दो-चरण लॉगिन चालू करें, और इंस्टॉल किया गया कोई भी रिमोट-एक्सेस ऐप हटाएँ।" } },
      { title: { en: "Beware of recovery scams", hi: "“पैसे वापस दिलाने” वाले धोखे से बचें" }, detail: { en: "People who promise to get your money back for a fee are often the same scammers.", hi: "फ़ीस लेकर पैसे वापस दिलाने का वादा करने वाले अक्सर वही ठग होते हैं।" } },
    ],
    cta: { label: { en: "See common scams", hi: "आम धोखे देखें" }, href: "/scams" },
  },
  {
    id: "tax-notice",
    region: "all",
    title: { en: "Answer a tax notice", hi: "टैक्स नोटिस का जवाब" },
    intro: {
      en: "Tax notices have firm deadlines but usually give you a chance to agree or explain. Most are about a mismatch, not fraud.",
      hi: "टैक्स नोटिस की समय-सीमा पक्की होती है, पर आम तौर पर सहमत होने या सफ़ाई देने का मौका मिलता है। ज़्यादातर नोटिस किसी आँकड़े के मेल न खाने के होते हैं, धोखाधड़ी के नहीं।",
    },
    steps: [
      { title: { en: "Confirm it's real", hi: "पुष्टि करें कि नोटिस असली है" }, detail: { en: "Check it in your account on the official tax website, not through links or numbers in the letter.", hi: "आधिकारिक टैक्स वेबसाइट पर अपने खाते में जाँचें, चिट्ठी के लिंक या नंबर से नहीं।" } },
      { title: { en: "Find the deadline and the reason", hi: "आख़िरी तारीख और कारण देखें" }, detail: { en: "Note what income or item they think is wrong and the date to respond.", hi: "देखें कि किस आय या चीज़ पर सवाल है और जवाब की आख़िरी तारीख क्या है।" } },
      { title: { en: "Agree and pay, or disagree with documents", hi: "सहमत हों तो भरें, असहमत हों तो दस्तावेज़ भेजें" }, detail: { en: "In India, respond on the income tax e-filing portal under pending actions. In the US, reply as the notice instructs.", hi: "भारत में आयकर ई-फ़ाइलिंग पोर्टल पर “Pending Actions” में जवाब दें। अमेरिका में नोटिस में बताए तरीके से जवाब दें।" } },
      { title: { en: "Ask for help if stuck", hi: "अटकें तो मदद लें" }, detail: { en: "In the US, the Taxpayer Advocate Service helps for free when a problem isn't getting resolved.", hi: "अमेरिका में Taxpayer Advocate Service मुफ़्त मदद करती है जब समस्या हल न हो रही हो।" } },
    ],
    cta: { label: { en: "Open the sample tax notice", hi: "टैक्स नोटिस का नमूना खोलें" }, href: "/app?sample=tax-notice" },
  },
  {
    id: "lease",
    region: "all",
    title: { en: "Before you sign a lease", hi: "किराए का अनुबंध साइन करने से पहले" },
    intro: {
      en: "Most lease problems come from terms people skimmed: auto-renewal, notice periods, fees and deposits.",
      hi: "किराए की ज़्यादातर दिक्कतें उन शर्तों से आती हैं जिन्हें लोग जल्दी में पढ़ लेते हैं: अपने-आप रिन्यू, नोटिस की अवधि, फ़ीस और डिपॉज़िट।",
    },
    steps: [
      { title: { en: "Find the term and the exit", hi: "अवधि और निकलने का तरीका देखें" }, detail: { en: "When does it end, does it renew itself, and how much notice must you give? Put that date in your calendar.", hi: "कब ख़त्म होता है, क्या अपने-आप रिन्यू होता है, और कितना नोटिस देना है? वह तारीख कैलेंडर में डालें।" } },
      { title: { en: "List every fee", hi: "हर फ़ीस की सूची बनाएँ" }, detail: { en: "Late fees, early termination, cleaning, maintenance and non-refundable charges add up.", hi: "लेट फ़ीस, जल्दी छोड़ने का जुर्माना, सफ़ाई, मेंटेनेंस और न लौटने वाले शुल्क मिलकर बड़ी रकम बनते हैं।" } },
      { title: { en: "Understand the deposit", hi: "डिपॉज़िट की शर्तें समझें" }, detail: { en: "What can be deducted, and when it comes back. Photograph the home at move-in.", hi: "क्या कटौती हो सकती है और कब लौटेगा। घर में आते समय फ़ोटो ले लें।" } },
      { title: { en: "Ask to change unfair terms", hi: "अनुचित शर्तें बदलवाने को कहें" }, detail: { en: "Rent increases, one-sided changes or arbitration clauses can often be negotiated before signing.", hi: "किराया बढ़ाने, एकतरफ़ा बदलाव या मध्यस्थता जैसी शर्तों पर साइन से पहले अक्सर बात हो सकती है।" } },
    ],
    cta: { label: { en: "Check the sample lease", hi: "किराए के अनुबंध का नमूना जाँचें" }, href: "/app?sample=lease" },
  },
];
