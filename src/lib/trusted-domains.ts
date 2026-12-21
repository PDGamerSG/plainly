/**
 * Real domains that must never be listed as reported scams. Scam messages
 * often quote the genuine site next to the fake one, and anyone could file a
 * report that names a bank. A listed domain covers its subdomains, so
 * "hdfcbank.com.verify.co" is not covered by "hdfcbank.com".
 */

/** Suffixes only a government, a bank or the military can register under. */
const SUFFIXES = ["gov", "mil", "gov.in", "nic.in", "mil.in", "bank.in", "fin.in", "gov.uk", "nhs.uk", "police.uk", "gc.ca", "gov.au", "europa.eu"];

const DOMAINS = [
  // Email and big platforms
  "gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "live.com", "icloud.com", "proton.me", "rediffmail.com",
  "google.com", "google.co.in", "youtube.com", "apple.com", "microsoft.com", "office.com", "microsoftonline.com",
  "facebook.com", "instagram.com", "whatsapp.com", "whatsapp.net", "wa.me", "telegram.org", "linkedin.com", "twitter.com", "x.com",
  "netflix.com", "spotify.com", "adobe.com", "dropbox.com", "docusign.com", "docusign.net", "zoom.us", "github.com",
  // Shopping, travel and payments
  "amazon.com", "amazon.in", "amazon.co.uk", "ebay.com", "walmart.com", "target.com", "bestbuy.com", "costco.com",
  "flipkart.com", "myntra.com", "meesho.com", "swiggy.com", "zomato.com", "irctc.co.in", "uber.com", "airbnb.com", "booking.com",
  "paypal.com", "venmo.com", "cash.app", "zellepay.com", "stripe.com", "visa.com", "mastercard.com",
  "paytm.com", "phonepe.com", "razorpay.com", "bhimupi.org.in", "npci.org.in", "ihmcl.co.in",
  // US banks, cards and credit bureaus
  "chase.com", "bankofamerica.com", "wellsfargo.com", "citi.com", "citibank.com", "capitalone.com", "usbank.com", "pnc.com",
  "truist.com", "tdbank.com", "ally.com", "discover.com", "americanexpress.com", "schwab.com", "fidelity.com", "navyfederal.org",
  "equifax.com", "experian.com", "transunion.com", "annualcreditreport.com",
  // Indian banks, insurers and regulators
  "sbi.co.in", "onlinesbi.sbi", "onlinesbi.com", "sbicard.com", "hdfcbank.com", "icicibank.com", "axisbank.com", "kotak.com",
  "pnbindia.in", "bankofbaroda.in", "bankofindia.co.in", "canarabank.com", "unionbankofindia.co.in", "indusind.com", "idfcfirstbank.com",
  "yesbank.in", "idbibank.in", "federalbank.co.in", "rblbank.com", "licindia.in", "rbi.org.in", "cibil.com",
  // Mail, parcels and tolls
  "usps.com", "ups.com", "fedex.com", "dhl.com", "bluedart.com", "delhivery.com", "royalmail.com",
  "e-zpassny.com", "ezpassnj.com", "ezpassva.com", "ezpassmd.com", "ezpassde.com", "paturnpike.com", "sunpass.com", "bayareafastrak.org", "thetollroads.com",
  // Phone and internet companies
  "verizon.com", "att.com", "t-mobile.com", "xfinity.com", "comcast.com", "spectrum.com",
  "airtel.in", "jio.com", "myvi.in", "bsnl.co.in", "vodafone.com",
];

/** Hosts where anyone can publish. The host itself is real; a site under it may not be, so only the bare name is covered. */
const SHARED_HOSTS = ["blogspot.com", "wordpress.com", "wixsite.com", "weebly.com", "github.io", "netlify.app", "vercel.app", "web.app", "firebaseapp.com", "pages.dev", "workers.dev", "herokuapp.com", "onrender.com", "amazonaws.com", "windows.net"];

const covered = new Set([...SUFFIXES, ...DOMAINS]);
const exact = new Set(SHARED_HOSTS);

/** True for a well-known real domain or any subdomain of one. */
export function isTrustedDomain(domain: string): boolean {
  const d = domain.toLowerCase().replace(/\.$/, "");
  if (exact.has(d)) return true;
  const labels = d.split(".");
  return labels.some((_, i) => covered.has(labels.slice(i).join(".")));
}
