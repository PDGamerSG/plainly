/**
 * Common scams, how to spot them and what to do. Based on FTC data for
 * 2024-2025 (impersonation, text scams, job and investment scams) and
 * Indian cyber-crime reporting (digital arrest, KYC, loan apps, task jobs).
 * Example messages are fictional and written for the demo.
 */

export type ScamRegion = "us" | "in" | "all";

interface Text {
  en: string;
  hi: string;
}

export interface ScamEntry {
  id: string;
  region: ScamRegion;
  title: Text;
  how: Text;
  signs: { en: string[]; hi: string[] };
  act: Text;
  example: string;
}

export const SCAMS: ScamEntry[] = [
  {
    id: "toll",
    region: "all",
    title: { en: "Unpaid toll or traffic fine", hi: "बकाया टोल या चालान" },
    how: {
      en: "A text says you owe a small toll or fine and must pay today through a link, or face late fees or a suspended licence. The site steals your card details.",
      hi: "मैसेज आता है कि आपका छोटा टोल या चालान बकाया है और आज ही लिंक से भरें, वरना जुर्माना या लाइसेंस निलंबन। वेबसाइट आपके कार्ड की जानकारी चुरा लेती है।",
    },
    signs: {
      en: ["Small amount with a big penalty threat", "Link that is not the official toll or traffic website", "Asks you to reply Y so the link becomes clickable"],
      hi: ["छोटी रकम, बड़ी जुर्माने की धमकी", "लिंक जो आधिकारिक टोल या ट्रैफ़िक वेबसाइट का नहीं", "लिंक चालू करने के लिए Y लिखकर जवाब देने को कहना"],
    },
    act: {
      en: "Do not click. Check your account on the official toll or e-challan website you find yourself. In the US, forward the text to 7726; in India, report it at cybercrime.gov.in or call 1930.",
      hi: "लिंक न खोलें। खुद ढूँढी हुई आधिकारिक टोल या ई-चालान वेबसाइट पर अपना खाता देखें। भारत में cybercrime.gov.in पर शिकायत करें या 1930 पर फ़ोन करें; अमेरिका में मैसेज 7726 पर फ़ॉरवर्ड करें।",
    },
    example: `E-ZPass Notice: You have an outstanding toll balance of $6.99. To avoid a late fee of $50.00, pay within 24 hours: https://ezpass-tollpay.top/us (Reply Y and reopen this message to activate the link.)`,
  },
  {
    id: "delivery",
    region: "all",
    title: { en: "Package delivery problem", hi: "पार्सल डिलीवरी में दिक्कत" },
    how: {
      en: "A text or email says a parcel could not be delivered and asks you to update your address or pay a small redelivery fee through a link.",
      hi: "मैसेज या ईमेल कहता है कि पार्सल डिलीवर नहीं हो सका, लिंक से पता अपडेट करें या छोटी री-डिलीवरी फ़ीस भरें।",
    },
    signs: {
      en: ["You were not expecting a package", "Fee to release or redeliver", "Lookalike link such as usps-redelivery-help.com"],
      hi: ["आप किसी पार्सल का इंतज़ार नहीं कर रहे थे", "पार्सल छुड़ाने या दोबारा भेजने की फ़ीस", "नकली जैसा लिंक, जैसे indiapost-redeliver.co"],
    },
    act: {
      en: "Track parcels only with the tracking number from the seller, on the carrier's official site or app.",
      hi: "पार्सल सिर्फ़ विक्रेता से मिले ट्रैकिंग नंबर से, कूरियर की आधिकारिक वेबसाइट या ऐप पर ट्रैक करें।",
    },
    example: `USPS: Your package is on hold because the address is incomplete. Update it within 12 hours and pay the $1.99 redelivery fee: https://usps-redelivery-help.com/track`,
  },
  {
    id: "bank",
    region: "all",
    title: { en: "Fake bank fraud alert", hi: "बैंक के नाम पर नकली अलर्ट" },
    how: {
      en: "A message that looks like your bank asks whether you made a purchase. If you reply or call, a fake fraud team asks for your login, card details or a one-time code to “stop” the charge.",
      hi: "बैंक जैसा दिखने वाला मैसेज पूछता है कि क्या आपने कोई खरीदारी की। जवाब देने या फ़ोन करने पर नकली टीम लॉगिन, कार्ड की जानकारी या OTP माँगती है, “लेन-देन रोकने” के नाम पर।",
    },
    signs: {
      en: ["Reply YES or NO to a purchase you did not make", "Asks for a one-time code, PIN or password", "Tells you to move money to a “safe account”"],
      hi: ["ऐसी खरीदारी पर हाँ या ना में जवाब माँगना जो आपने नहीं की", "OTP, PIN या पासवर्ड माँगना", "पैसे “सुरक्षित खाते” में भेजने को कहना"],
    },
    act: {
      en: "Hang up. Call the number on the back of your card. Your bank will never ask for a one-time code or tell you to move money.",
      hi: "फ़ोन काट दें। कार्ड के पीछे लिखे नंबर पर बैंक को फ़ोन करें। बैंक कभी OTP नहीं माँगता, न पैसे दूसरी जगह भेजने को कहता है।",
    },
    example: `Chase Fraud Alert: Did you attempt a purchase of $1,249.00 at Best Buy? Reply YES or NO. If this was not you, call our fraud department at 8005550199 immediately and have your card and online banking password ready.`,
  },
  {
    id: "kyc",
    region: "in",
    title: { en: "KYC update or account block", hi: "KYC अपडेट या खाता ब्लॉक" },
    how: {
      en: "An SMS or WhatsApp says your bank account, SIM or wallet will be blocked today unless you update KYC through a link or share an OTP with an “officer”.",
      hi: "SMS या WhatsApp कहता है कि KYC अपडेट न करने पर आज ही आपका बैंक खाता, सिम या वॉलेट ब्लॉक हो जाएगा, लिंक से अपडेट करें या “अधिकारी” को OTP बताएँ।",
    },
    signs: {
      en: ["Deadline of today or a few hours", "Link that is not your bank's domain", "Asks for OTP, PAN, Aadhaar or a small UPI fee"],
      hi: ["आज या कुछ घंटों की समय-सीमा", "लिंक जो आपके बैंक का डोमेन नहीं", "OTP, PAN, आधार या छोटी UPI फ़ीस माँगना"],
    },
    act: {
      en: "Banks do KYC in the branch or official app, never through links in texts. Report at cybercrime.gov.in, call 1930 if money was lost, and report the number on Sanchar Saathi.",
      hi: "बैंक KYC शाखा या आधिकारिक ऐप से करते हैं, मैसेज के लिंक से कभी नहीं। cybercrime.gov.in पर शिकायत करें, पैसे गए हों तो 1930 पर फ़ोन करें, और नंबर की शिकायत संचार साथी पर करें।",
    },
    example: `Dear customer, your SBl account will be BLOCKED today due to pending KYC update. Update your PAN card immediately: http://sbi-kyc-update.in-verify.co/upd. For help call our KYC officer and share the OTP received.`,
  },
  {
    id: "digital-arrest",
    region: "in",
    title: { en: "“Digital arrest” video call", hi: "“डिजिटल अरेस्ट” वीडियो कॉल" },
    how: {
      en: "Callers posing as CBI, police, customs or TRAI say a parcel with drugs or a crime is linked to your Aadhaar. They keep you on a video call for hours and demand money to “clear your name”.",
      hi: "CBI, पुलिस, कस्टम या TRAI बनकर फ़ोन करने वाले कहते हैं कि ड्रग्स वाला पार्सल या कोई अपराध आपके आधार से जुड़ा है। घंटों वीडियो कॉल पर रखते हैं और “नाम साफ़ करने” के लिए पैसे माँगते हैं।",
    },
    signs: {
      en: ["Police or agency contacting you by WhatsApp or video call", "Told not to tell family", "Asked to transfer money for “verification”"],
      hi: ["पुलिस या एजेंसी का WhatsApp या वीडियो कॉल पर संपर्क", "परिवार को न बताने को कहना", "“जाँच” के लिए पैसे भेजने को कहना"],
    },
    act: {
      en: "There is no such thing as a digital arrest. End the call, tell family, and call 1930 or report at cybercrime.gov.in.",
      hi: "“डिजिटल अरेस्ट” जैसी कोई चीज़ नहीं होती। कॉल काटें, परिवार को बताएँ, और 1930 पर फ़ोन करें या cybercrime.gov.in पर शिकायत करें।",
    },
    example: `This is CBI officer Sharma. A parcel containing drugs was booked with your Aadhaar. This is a money laundering case. Stay on the video call and do not tell anyone or you will be arrested. Transfer your savings for verification.`,
  },
  {
    id: "task-job",
    region: "all",
    title: { en: "Easy online job or tasks", hi: "आसान ऑनलाइन नौकरी या टास्क" },
    how: {
      en: "A stranger offers part-time work: like videos, rate products or hotels. Small payouts come first, then you must “deposit” to unlock bigger tasks, and the money never comes back.",
      hi: "अनजान व्यक्ति पार्ट-टाइम काम देता है: वीडियो लाइक करना, प्रोडक्ट या होटल को रेटिंग देना। पहले थोड़े पैसे मिलते हैं, फिर बड़े टास्क के लिए “डिपॉज़िट” माँगते हैं, जो कभी वापस नहीं आता।",
    },
    signs: {
      en: ["Unsolicited job offer on WhatsApp or Telegram", "Pay far above normal for simple tasks", "You must pay or deposit to keep earning"],
      hi: ["WhatsApp या Telegram पर बिना माँगे नौकरी का ऑफ़र", "आसान काम के लिए बहुत ज़्यादा पैसे", "कमाई जारी रखने के लिए पैसे जमा करने होंगे"],
    },
    act: {
      en: "Real employers never ask you to pay to work. Stop replying, block the contact, and report it.",
      hi: "असली नौकरी देने वाला कभी काम के बदले पैसे नहीं माँगता। जवाब देना बंद करें, नंबर ब्लॉक करें और शिकायत करें।",
    },
    example: `Hi! Part-time job opportunity, earn $300 per day. Just like videos and complete simple tasks. Contact our HR on WhatsApp to start today. Registration fee of $20 is refundable.`,
  },
  {
    id: "investment",
    region: "all",
    title: { en: "Investment or trading group", hi: "निवेश या ट्रेडिंग ग्रुप" },
    how: {
      en: "A group or “mentor” shows screenshots of big profits and promises guaranteed returns on a trading app. The app shows gains, but withdrawals need more fees, and then it disappears.",
      hi: "कोई ग्रुप या “मेंटर” बड़े मुनाफ़े के स्क्रीनशॉट दिखाता है और ट्रेडिंग ऐप पर पक्की कमाई का वादा करता है। ऐप में मुनाफ़ा दिखता है, पर निकालने के लिए और फ़ीस माँगी जाती है, फिर सब गायब।",
    },
    signs: {
      en: ["Guaranteed or daily returns", "VIP trading group or crypto “signals”", "Withdrawal blocked until you pay a tax or fee"],
      hi: ["पक्का या रोज़ का मुनाफ़ा", "VIP ट्रेडिंग ग्रुप या क्रिप्टो “सिग्नल”", "पैसे निकालने से पहले टैक्स या फ़ीस"],
    },
    act: {
      en: "Investment scams caused about half of US fraud losses in 2025 and most of India's cyber-fraud losses. Only use regulated brokers you find yourself (SEBI-registered in India), and never pay to withdraw your own money.",
      hi: "भारत में साइबर धोखाधड़ी के ज़्यादातर नुकसान और अमेरिका में लगभग आधे नुकसान निवेश योजनाओं से होते हैं। सिर्फ़ SEBI में पंजीकृत ब्रोकर इस्तेमाल करें, और अपने ही पैसे निकालने के लिए कभी फ़ीस न दें।",
    },
    example: `Join our VIP trading group! Our mentor guarantees 5% daily profit. Double your money in 3 weeks, risk-free returns. Download the app and deposit to start.`,
  },
  {
    id: "loan-app",
    region: "in",
    title: { en: "Loan app harassment", hi: "लोन ऐप की धमकियाँ" },
    how: {
      en: "Instant loan apps take access to contacts and photos, charge huge fees, then threaten to message your contacts or share edited photos if you don't pay at once.",
      hi: "तुरंत लोन देने वाले ऐप कॉन्टैक्ट और फ़ोटो की अनुमति लेते हैं, भारी फ़ीस काटते हैं, फिर तुरंत भुगतान न करने पर कॉन्टैक्ट्स को मैसेज भेजने या एडिट की हुई फ़ोटो फैलाने की धमकी देते हैं।",
    },
    signs: {
      en: ["Threats to contact family, friends or employer", "Morphed photos or “defaulter” posters", "Payment to a personal UPI ID"],
      hi: ["परिवार, दोस्तों या दफ़्तर को बताने की धमकी", "एडिट की हुई फ़ोटो या “डिफ़ॉल्टर” पोस्टर", "किसी निजी UPI ID पर भुगतान"],
    },
    act: {
      en: "Do not pay under threat. Save screenshots, revoke the app's contacts and photo access, report it at sachet.rbi.org.in and cybercrime.gov.in, or call 1930.",
      hi: "धमकी में आकर भुगतान न करें। स्क्रीनशॉट रखें, ऐप से कॉन्टैक्ट और फ़ोटो की अनुमति हटाएँ, sachet.rbi.org.in और cybercrime.gov.in पर शिकायत करें, या 1930 पर फ़ोन करें।",
    },
    example: `Your loan of Rs. 4,000 is OVERDUE. Pay Rs. 6,850 within 2 hours to quickrupee.recovery@okaxis or we will send your morphed photos to all your contacts and make you viral as a fraud.`,
  },
  {
    id: "tech-support",
    region: "all",
    title: { en: "Fake tech support or refund", hi: "नकली टेक सपोर्ट या रिफ़ंड" },
    how: {
      en: "A pop-up, call or email says your computer is infected or you are owed a refund, and asks you to install AnyDesk or TeamViewer so “support” can help. Then they take over your bank.",
      hi: "पॉप-अप, कॉल या ईमेल कहता है कि आपके कंप्यूटर में वायरस है या आपको रिफ़ंड मिलना है, और AnyDesk या TeamViewer इंस्टॉल करवाता है। फिर वे आपके बैंक खाते पर कब्ज़ा कर लेते हैं।",
    },
    signs: {
      en: ["Asks you to install remote-access software", "Overpaid refund you must send back", "Gift cards or crypto as payment"],
      hi: ["रिमोट-एक्सेस ऐप इंस्टॉल करवाना", "ज़्यादा रिफ़ंड जो आपको लौटाना है", "गिफ़्ट कार्ड या क्रिप्टो में भुगतान"],
    },
    act: {
      en: "Never let a stranger control your device. Uninstall the app, change passwords from another device, and call your bank.",
      hi: "किसी अनजान को अपना फ़ोन या कंप्यूटर कंट्रोल न करने दें। ऐप हटाएँ, दूसरे डिवाइस से पासवर्ड बदलें और बैंक को फ़ोन करें।",
    },
    example: `Microsoft Security Alert: Your computer is infected and your bank account is at risk. Call support immediately. Our technician will connect using AnyDesk to remove the virus. A refund of $399 will be processed to your account.`,
  },
  {
    id: "government",
    region: "us",
    title: { en: "IRS, Social Security or police impersonation", hi: "IRS, सोशल सिक्योरिटी या पुलिस बनकर ठगी" },
    how: {
      en: "A caller or letter claims to be the IRS, Social Security or a sheriff and says you owe money or face arrest, payable today by gift card, wire or crypto.",
      hi: "कोई खुद को IRS, सोशल सिक्योरिटी या पुलिस बताकर कहता है कि आप पर पैसे बकाया हैं वरना गिरफ़्तारी होगी, आज ही गिफ़्ट कार्ड, वायर या क्रिप्टो से भरें।",
    },
    signs: {
      en: ["Threat of arrest or deportation", "Payment by gift card, wire or crypto", "Demand to pay immediately without a chance to appeal"],
      hi: ["गिरफ़्तारी या देश से निकालने की धमकी", "गिफ़्ट कार्ड, वायर या क्रिप्टो से भुगतान", "बिना अपील का मौका दिए तुरंत भुगतान"],
    },
    act: {
      en: "Government agencies contact you by mail first and never take gift cards. Hang up and report it at reportfraud.ftc.gov.",
      hi: "सरकारी विभाग पहले डाक से संपर्क करते हैं और गिफ़्ट कार्ड कभी नहीं लेते। फ़ोन काटें और reportfraud.ftc.gov पर शिकायत करें।",
    },
    example: `This is the IRS. You owe $2,480 in back taxes. A warrant has been issued for your arrest. To avoid jail, pay today using Google Play gift cards and do not hang up.`,
  },
  {
    id: "prize",
    region: "all",
    title: { en: "Prize, lottery or lucky draw", hi: "इनाम, लॉटरी या लकी ड्रॉ" },
    how: {
      en: "You are told you won a prize, lottery or car, often from a famous brand or TV show, but must pay a processing fee or tax to receive it.",
      hi: "बताया जाता है कि आपने इनाम, लॉटरी या कार जीती है, अक्सर किसी बड़े ब्रांड या टीवी शो के नाम पर, पर पाने के लिए प्रोसेसिंग फ़ीस या टैक्स भरना होगा।",
    },
    signs: {
      en: ["You never entered", "Fee or tax before you receive anything", "Pressure to claim within hours"],
      hi: ["आपने कभी हिस्सा ही नहीं लिया", "कुछ मिलने से पहले फ़ीस या टैक्स", "कुछ ही घंटों में दावा करने का दबाव"],
    },
    act: {
      en: "Real prizes never ask you to pay to receive them. Don't reply or pay.",
      hi: "असली इनाम पाने के लिए कभी पैसे नहीं देने पड़ते। न जवाब दें, न भुगतान करें।",
    },
    example: `Congratulations! You have won Rs. 25,00,000 in the lucky draw. Claim your prize today by paying a processing fee of Rs. 12,500. Do not share this message with anyone.`,
  },
  {
    id: "wrong-number",
    region: "all",
    title: { en: "“Wrong number” friendship", hi: "“गलत नंबर” से दोस्ती" },
    how: {
      en: "A friendly stranger texts the wrong number, apologises and keeps chatting. Weeks later the new friend introduces an investment or asks for money.",
      hi: "कोई अनजान दोस्ताना अंदाज़ में गलत नंबर पर मैसेज करता है, माफ़ी माँगता है और बात जारी रखता है। हफ़्तों बाद यह नया दोस्त कोई निवेश बताता है या पैसे माँगता है।",
    },
    signs: {
      en: ["Opens with “Is this Linda?” or “Sorry, wrong number”", "Moves the chat to WhatsApp or Telegram", "Eventually mentions crypto or a trading app"],
      hi: ["“क्या यह रीना है?” या “माफ़ कीजिए, गलत नंबर” से शुरुआत", "बातचीत WhatsApp या Telegram पर ले जाना", "आख़िर में क्रिप्टो या ट्रेडिंग ऐप की बात"],
    },
    act: {
      en: "Don't reply to unknown numbers. Never send money or invest because someone you only know online suggests it.",
      hi: "अनजान नंबरों को जवाब न दें। सिर्फ़ ऑनलाइन जान-पहचान वाले के कहने पर कभी पैसे न भेजें, न निवेश करें।",
    },
    example: `Hi, is this Linda? Sorry, wrong number! You seem nice though, how are you? I'm a trader in Singapore, maybe we can chat on WhatsApp. I can show you how I make guaranteed returns.`,
  },
];

export const getScam = (id: string | null | undefined) => SCAMS.find((s) => s.id === id);
