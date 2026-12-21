/**
 * Sample documents for demos and tests. Every organisation, person and
 * number here is fictional.
 */
export interface SampleDoc {
  id: string;
  title: string;
  blurb: string;
  text: string;
}

/** Hindi titles and blurbs for the sample gallery. The documents themselves stay in their original language. */
export const SAMPLE_HI: Record<string, { title: string; blurb: string }> = {
  "medical-bill": { title: "अस्पताल का बिल", blurb: "इमरजेंसी इलाज, बीमा समायोजन के साथ" },
  lease: { title: "किराए का अनुबंध", blurb: "12 महीने, अपने-आप रिन्यू और फ़ीस की शर्तें" },
  "credit-offer": { title: "क्रेडिट कार्ड ऑफ़र", blurb: "0% शुरुआती ब्याज, बारीक शर्तों के साथ" },
  "scam-email": { title: "संदिग्ध ईमेल", blurb: "“आपका खाता बंद हो जाएगा”" },
  "tax-notice": { title: "टैक्स नोटिस", blurb: "प्रस्तावित आकलन, अपील के अधिकार के साथ" },
  "insurance-eob": { title: "बीमा विवरण", blurb: "नामंज़ूर दावे वाला Explanation of Benefits" },
  "job-offer": { title: "नौकरी का ऑफ़र लेटर", blurb: "नॉन-कम्पीट और पैसे लौटाने की शर्तें" },
  "kyc-sms": { title: "बैंक KYC मैसेज", blurb: "“आज आपका खाता ब्लॉक हो जाएगा”" },
  "gym-contract": { title: "जिम सदस्यता अनुबंध", blurb: "मुफ़्त ट्रायल जो 24 महीने के प्लान में बदल जाता है" },
  "power-disconnection": { title: "बिजली कटने का नोटिस", blurb: "15 दिन में भरें वरना कनेक्शन कटेगा" },
  "pay-or-quit": { title: "किराया भरो या घर छोड़ो नोटिस", blurb: "भरने या छोड़ने के लिए तीन दिन" },
  "toll-text": { title: "बकाया टोल का मैसेज", blurb: "अमेरिका में सबसे ज़्यादा शिकायत वाला धोखा" },
  "loan-app-threat": { title: "लोन ऐप की धमकी", blurb: "“आपके सभी कॉन्टैक्ट्स को मैसेज भेजेंगे”" },
};

export const SAMPLES: SampleDoc[] = [
  {
    id: "medical-bill",
    title: "Hospital bill",
    blurb: "Emergency visit with an insurance adjustment",
    text: `Riverside Community Hospital
Patient Financial Services
1450 Harbor View Road, Suite 200

Statement date: December 2, 2026
Patient name: Maria Delgado
Account number: RCH-88213542
Guarantor: Maria Delgado, 82 Willow Street, Apt 4B
Phone: (555) 201-7788

Dear Maria Delgado,

Below is a summary of charges for your visit on November 18, 2026. Your insurance plan has processed this claim.

Date of service   Description                                   Amount
11/18/2026        Emergency department visit, level 4 .......... $1,840.00
11/18/2026        CT scan, head without contrast ............... $2,310.00
11/18/2026        CT scan, head without contrast ............... $2,310.00
11/18/2026        Comprehensive metabolic panel ................ $412.00
11/18/2026        Insurance payment - Blue Meadow Health Plan .. -$2,104.00
11/18/2026        Contractual adjustment ....................... -$1,000.00

Patient responsibility: $3,768.00
Amount due: $3,768.00
Please pay by January 14, 2027.

The CT scan was performed by an out-of-network radiology group.

Balances unpaid after 90 days may be referred to a collection agency and reported to credit bureaus. A late fee of $35 applies to payments received after the due date.

Financial assistance is available for eligible patients. To apply, call our billing office or visit the patient portal. You may request an itemized bill at any time.`,
  },
  {
    id: "lease",
    title: "Apartment lease",
    blurb: "12-month lease with renewal and fee terms",
    text: `MAPLE COURT APARTMENTS
Residential Lease Agreement

This Lease is made on January 5, 2027 between Maple Court Property Management LLC ("Landlord") and Tenant: Jordan Ellis ("Tenant") for the premises at 310 Cedar Lane, Unit 12.

1. TERM. The lease term begins on February 1, 2027 and ends on January 31, 2028.

2. RENT. Monthly rent is $1,650.00, due on the first day of each month. A late fee of $75.00 will be charged if rent is not received by the 5th, plus $10 per day thereafter.

3. RENEWAL. This lease will automatically renew for successive 12-month terms unless either party gives sixty (60) days' written notice of non-renewal before the end of the current term. Upon renewal, rent will increase by 6% annually.

4. SECURITY DEPOSIT. Tenant shall pay a security deposit of $1,650.00. A carpet cleaning fee of $250 will be deducted from the security deposit at move-out. The application fee of $85 and the administrative fee of $300 are non-refundable.

5. EARLY TERMINATION. If Tenant ends this lease before the end of the term, Tenant shall pay an early termination fee equal to two months' rent ($3,300.00).

6. LIABILITY. Landlord shall not be liable for any loss or damage to Tenant's personal property, and Tenant agrees to indemnify and hold harmless Landlord from all claims.

7. CHANGES. Landlord reserves the right to modify the community rules and fees at its sole discretion with 15 days' notice.

8. DISPUTES. Any dispute arising from this Lease shall be resolved by binding arbitration. Tenant waives any right to a jury trial or to participate in a class action.

Signed: ____________________  Date: __________`,
  },
  {
    id: "credit-offer",
    title: "Credit card offer",
    blurb: "0% intro APR with fine print",
    text: `NORTHSTAR REWARDS CARD
You're pre-approved! Enjoy 0% intro APR on purchases and balance transfers for 12 months.

Summary of terms

Annual Percentage Rate (APR) for purchases: 0% introductory APR for 12 months from account opening. After that, your APR will be 29.99%. This APR will vary with the market based on the Prime Rate.

Balance transfer fee: 5% of the amount of each transfer, minimum $5.

Penalty APR: Up to 31.99%. This APR may be applied to your account if you make a late payment. The penalty APR may apply indefinitely.

Annual fee: $0 the first year, then $95.

Late payment fee: Up to $41.
Returned payment fee: Up to $41.
Foreign transaction fee: 3% of each transaction in U.S. dollars.

How we calculate your balance: We use a method called "average daily balance (including new purchases)."

Minimum payment: the greater of $35 or 1% of your balance plus interest and fees.

We may change the terms of this agreement, including APRs and fees, at our discretion, subject to applicable law.

Arbitration: You and we agree that any claim will be resolved by binding arbitration. You may reject this arbitration provision by sending written notice within 60 days of account opening.

We may share your information with our marketing partners.

Offer expires March 31, 2027. Respond by that date to accept.`,
  },
  {
    id: "scam-email",
    title: "Suspicious email",
    blurb: "\"Your account will be suspended\"",
    text: `From: Account Security Team <alerts@securetrust-verify.xyz>
Subject: URGENT: Unusual sign-in activity - action required

Dear Customer,

We detected unusual activity on your SecureTrust online banking account. For your protection, your account will be suspended within 24 hours unless you verify your identity.

To restore full access, click the secure link below and confirm your account details, including your card number, CVV and the one-time code (OTP) we will send to your phone:

http://bit.ly/st-restore-access

If you do not complete verification immediately, your funds will be frozen and the matter will be referred to the police for investigation.

As an alternative, you may settle the verification fee of $200 using Google Play gift cards. Do not share this message with anyone, including bank staff, as this is a confidential security procedure.

Thank you,
SecureTrust Security Department`,
  },
  {
    id: "tax-notice",
    title: "Tax notice",
    blurb: "Proposed assessment with appeal rights",
    text: `STATE OF WESTMORE
Department of Revenue
Notice of Proposed Assessment

Notice date: December 1, 2026
Taxpayer: Samuel Okafor
Taxpayer ID: WR-4410293
Tax year: 2025

We reviewed your 2025 individual income tax return and found a difference between the income you reported and the income reported to us by your employer and financial institutions.

Additional tax:            $612.00
Penalty (failure to pay):  $153.00
Interest through notice date: $77.17
Total amount due:          $842.17

WHAT YOU NEED TO DO
If you agree, pay the total amount due by January 15, 2027 to avoid additional interest. Interest continues to accrue at 7% per year on unpaid tax.

If you do not agree, you must respond within 30 days of the notice date. You have the right to appeal and to request a hearing with the Office of Appeals. Include copies of any documents that support your position.

If you do not respond or pay, this proposed assessment will become final, and we may begin collection action, including wage garnishment.

Questions? Visit our website or call the number on our official site. Do not send cash.`,
  },
  {
    id: "insurance-eob",
    title: "Insurance statement",
    blurb: "Explanation of Benefits with a denied claim",
    text: `NORTHSTAR HEALTH PLAN
Explanation of Benefits
THIS IS NOT A BILL

Statement date: November 28, 2026
Member: Priya Raman
Member ID: NSH-77310492
Claim number: 26-1104-5521
Provider: Lakeview Imaging Center (out-of-network)
Date of service: October 30, 2026

Service                         Billed      Allowed     Plan paid   You may owe
MRI, knee without contrast      $2,850.00   $0.00       $0.00       $2,850.00
Radiologist reading fee         $340.00     $0.00       $0.00       $340.00
Total                           $3,190.00   $0.00       $0.00       $3,190.00

Claim status: DENIED
Reason code CO-197: Precertification/authorization absent.
Radiologist reading fee adjustment: CO-45.

Your plan year deductible: $1,500.00. Amount applied to date: $1,500.00.
Out-of-pocket maximum: $6,000.00. Amount met to date: $2,120.00.

YOUR RIGHT TO APPEAL
If you disagree with this decision, you may file an internal appeal within 180 days of receiving this notice. You may also ask for an external review by an independent organization. To request an urgent appeal for ongoing care, call Member Services.

The provider may bill you for the amount shown under "You may owe." Out-of-network providers may balance bill you for charges above the allowed amount.`,
  },
  {
    id: "job-offer",
    title: "Job offer letter",
    blurb: "Offer with non-compete and repayment terms",
    text: `BRIGHTWAVE ANALYTICS INC.
Offer of Employment

December 4, 2026

Dear Alex Moreno,

We are pleased to offer you the position of Data Analyst, starting on January 11, 2027. This offer expires on December 18, 2026; please sign and return it by that date to accept.

Compensation. Your base salary will be $68,000 per year, paid every two weeks. You will be eligible for a discretionary annual bonus of up to 5% of base salary, paid at the company's sole discretion.

Probation. The first 90 days are a probationary period. Your employment is at-will, which means either you or the company may end it at any time, with or without cause or notice.

Training repayment. If you leave within 24 months of your start date, you agree to repay $6,500 in training costs, deducted from your final paycheck where permitted by law.

Non-compete. For 18 months after your employment ends, you will not work for any competitor or start a competing business anywhere in North America.

Intellectual property. All work, inventions and ideas you create during your employment, including on personal time, belong to the company.

Disputes. Any dispute will be resolved by binding arbitration, and you waive the right to a jury trial or to participate in a class action.

Benefits. You will be eligible for health insurance after a 60-day waiting period. Paid time off accrues at 10 days per year.

Sincerely,
Dana Whitfield
Head of People`,
  },
  {
    id: "kyc-sms",
    title: "Bank KYC text (India)",
    blurb: "\"Your account will be blocked today\"",
    text: `Dear customer, your SBl account will be BLOCKED today due to pending KYC update. Update your PAN card immediately to avoid suspension. Click: http://sbi-kyc-update.in-verify.co/upd

Do not ignore. Last warning. For help call our KYC officer on +91 98765 43210 and share the OTP received to complete verification. A processing fee of Rs. 10 will be charged via UPI to reactivate your account.`,
  },
  {
    id: "gym-contract",
    title: "Gym membership contract",
    blurb: "Free trial that turns into a 24-month plan",
    text: `IRONPEAK FITNESS
Membership Agreement

Member: Chris Dalton
Agreement date: December 6, 2026

FREE TRIAL. Your membership starts with a 14-day free trial. Unless you cancel before the trial ends on December 20, 2026, your membership will convert automatically to a 24-month Premium plan.

DUES. Monthly dues are $59.99, charged to your card on file by automatic payment on the 1st of each month. An annual maintenance fee of $49.00 will be charged each March 1. A one-time enrollment fee of $99.00 is non-refundable.

PRICE CHANGES. IronPeak may increase monthly dues at any time with 30 days' notice.

CANCELLATION. To cancel after the trial, you must send a written cancellation request by certified mail to our corporate office at least 60 days before your next billing date. Cancellations by phone, email or in person are not accepted. Cancelling before the end of the 24-month term requires an early termination fee of $300.00.

FREEZE. Memberships may be frozen for up to 3 months per year for a fee of $15.00 per month.

LIABILITY. IronPeak is not responsible for injury, theft or loss on the premises, and you agree to hold harmless IronPeak and its staff from all claims.`,
  },
  {
    id: "power-disconnection",
    title: "Electricity disconnection notice (India)",
    blurb: "Pay within 15 days or supply is cut",
    text: `DAKSHIN VIDYUT DISTRIBUTION LIMITED
Disconnection Notice under Section 56 of the Electricity Act, 2003

Notice date: 2 December 2026
Consumer name: Ravi Kumar
Consumer number: 4410029871
Address: 14 Lake View Road, Jayanagar

Your electricity bill for October 2026 remains unpaid.

Energy charges: Rs. 2,840.00
Fixed charges: Rs. 220.00
Late payment surcharge: Rs. 61.20
Total amount payable: Rs. 3,121.20

If the total amount payable is not received within 15 days of this notice, your electricity supply will be disconnected without further notice. A reconnection fee of Rs. 500.00 will be charged to restore supply.

You may pay online, at any customer care centre, or through authorised payment apps. If you have already paid, please ignore this notice. For billing disputes, contact the Consumer Grievance Redressal Forum.`,
  },
  {
    id: "pay-or-quit",
    title: "Pay rent or quit notice",
    blurb: "Three days to pay or leave",
    text: `THREE-DAY NOTICE TO PAY RENT OR QUIT

To: Tenant Jordan Ellis and all others in possession
Premises: 310 Cedar Lane, Unit 12

Date of notice: December 7, 2026

You are hereby notified that rent is now due and unpaid for the premises above, in the amount of $1,650.00 for the period December 1, 2026 to December 31, 2026, plus late fees of $115.00.

Total due: $1,765.00

WITHIN THREE (3) DAYS after service of this notice, you are required to pay the amount due in full or to vacate and surrender possession of the premises. If you fail to do so, the landlord will begin legal proceedings for unlawful detainer (eviction) against you to recover possession, rent owed, court costs and attorney fees.

Payment must be made by cashier's check or money order to Maple Court Property Management LLC at the leasing office.

Landlord / Agent: Maple Court Property Management LLC`,
  },
  {
    id: "toll-text",
    title: "Unpaid toll text",
    blurb: "The most reported scam text in the US",
    text: `+1 (802) 555-0143
Today 9:41 AM

E-ZPass Notice: You have an outstanding toll balance of $6.99. To avoid a late fee of $50.00 and suspension of your driving privileges, pay within 24 hours:

https://ezpass-tollpay.top/us

(Reply Y and reopen this message to activate the link, or copy it into your browser.)`,
  },
  {
    id: "loan-app-threat",
    title: "Loan app recovery threat",
    blurb: "\"We will message all your contacts\"",
    text: `WhatsApp message from +91 70000 12345

Dear customer, your loan of Rs. 4,000 from QuickRupee app is OVERDUE by 2 days. Total payable now Rs. 6,850 including penalty.

Pay within 2 hours to this UPI ID quickrupee.recovery@okaxis or we will send your morphed photos to all your contacts and make you viral as a fraud. We will also inform your employer and family.

This is final warning. Do not ignore.`,
  },
];

export const getSample = (id: string | null | undefined) => SAMPLES.find((s) => s.id === id);

/** The last day each sample still reads as current. Samples with far-off dates are left out. */
const FRESH_UNTIL: Record<string, string> = {
  "medical-bill": "2027-01-07",
  "tax-notice": "2026-12-26",
  "insurance-eob": "2027-05-20",
  "credit-offer": "2027-03-20",
  "job-offer": "2026-12-14",
  "gym-contract": "2026-12-16",
  "power-disconnection": "2026-12-14",
  "pay-or-quit": "2026-12-08",
};
const MONTHS = "January|February|March|April|May|June|July|August|September|October|November|December".split("|");
const DATES = new RegExp(`\\b(${MONTHS.join("|")}) (\\d{1,2}), (\\d{4})\\b|\\b(\\d{1,2}) (${MONTHS.join("|")}) (\\d{4})\\b|\\b(\\d{2})/(\\d{2})/(\\d{4})\\b`, "g");
const DAY = 86_400_000;

/** The sample as it would read today: once its dates have passed, every date moves on by the same number of whole weeks. */
export function sampleText(sample: SampleDoc, today: string): string {
  const until = FRESH_UNTIL[sample.id];
  if (!until || today <= until) return sample.text;
  const shift = Math.ceil((Date.parse(today) - Date.parse(until)) / (7 * DAY)) * 7 * DAY;
  return sample.text.replace(DATES, (_, m1, d1, y1, d2, m2, y2, mm, dd, y3) => {
    const month = m1 || m2 ? MONTHS.indexOf(m1 ?? m2) : Number(mm) - 1;
    const d = new Date(Date.UTC(Number(y1 ?? y2 ?? y3), month, Number(d1 ?? d2 ?? dd)) + shift);
    const [day, name, year] = [d.getUTCDate(), MONTHS[d.getUTCMonth()], d.getUTCFullYear()];
    if (m1) return `${name} ${day}, ${year}`;
    if (m2) return `${day} ${name} ${year}`;
    return `${String(d.getUTCMonth() + 1).padStart(2, "0")}/${String(day).padStart(2, "0")}/${year}`;
  });
}
