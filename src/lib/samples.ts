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
];

export const getSample = (id: string | null | undefined) => SAMPLES.find((s) => s.id === id);
