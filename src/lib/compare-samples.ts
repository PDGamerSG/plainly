import { getSample } from "./samples";

/** A fictional renewal of the sample lease, for the compare demo. */
export const RENEWAL_SAMPLE = `MAPLE COURT APARTMENTS
Residential Lease Agreement

This Lease is made on December 1, 2027 between Maple Court Property Management LLC ("Landlord") and Tenant: Jordan Ellis ("Tenant") for the premises at 310 Cedar Lane, Unit 12.

1. TERM. The lease term begins on February 1, 2028 and ends on January 31, 2029.

2. RENT. Monthly rent is $1,795.00, due on the first day of each month. A late fee of $95.00 will be charged if rent is not received by the 3rd, plus $15 per day thereafter.

3. RENEWAL. This lease will automatically renew for successive 12-month terms unless either party gives ninety (90) days' written notice of non-renewal before the end of the current term. Upon renewal, rent will increase by 8% annually.

4. SECURITY DEPOSIT. Tenant shall pay a security deposit of $1,795.00. A carpet cleaning fee of $250 will be deducted from the security deposit at move-out. The application fee of $85 and the administrative fee of $300 are non-refundable.

5. EARLY TERMINATION. If Tenant ends this lease before the end of the term, Tenant shall pay an early termination fee equal to three months' rent ($5,385.00).

6. LIABILITY. Landlord shall not be liable for any loss or damage to Tenant's personal property, and Tenant agrees to indemnify and hold harmless Landlord from all claims.

7. CHANGES. Landlord reserves the right to modify the community rules and fees at its sole discretion with 15 days' notice.

8. DISPUTES. Any dispute arising from this Lease shall be resolved by binding arbitration. Tenant waives any right to a jury trial or to participate in a class action.

9. UTILITIES. Tenant shall pay a monthly amenity and trash fee of $45.00 in addition to rent.

Signed: ____________________  Date: __________`;

export const COMPARE_SAMPLE = {
  before: { name: "Lease 2027", text: getSample("lease")!.text },
  after: { name: "Renewal 2028", text: RENEWAL_SAMPLE },
};
