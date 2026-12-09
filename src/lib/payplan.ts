/**
 * Payment plan maths: how long a balance takes to clear at a given monthly
 * payment and rate, or what monthly payment clears it in a given number of
 * months. Interest compounds monthly at APR / 12, like most cards and loans.
 */

export interface PlanInput {
  balance: number;
  /** Annual percentage rate, e.g. 24.99. Zero for interest-free plans. */
  apr: number;
  /** Either a monthly payment or a number of months. */
  monthly?: number;
  months?: number;
  /** ISO date of the first payment. */
  start: string;
}

export interface PlanResult {
  ok: boolean;
  /** Why the plan never finishes, e.g. the payment does not cover interest. */
  problem?: string;
  monthly: number;
  months: number;
  totalPaid: number;
  totalInterest: number;
  /** ISO date of the last payment. */
  payoffDate: string;
  /** Balance after each payment, for a small chart. */
  balances: number[];
}

const round2 = (n: number) => Math.round(n * 100) / 100;

export function addMonths(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1 + n, 1));
  const last = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).getUTCDate();
  date.setUTCDate(Math.min(d, last));
  return date.toISOString().slice(0, 10);
}

/** Monthly payment that clears `balance` in `months` at `apr`. */
export function paymentFor(balance: number, apr: number, months: number): number {
  const r = apr / 100 / 12;
  if (months <= 0) return balance;
  if (r === 0) return Math.ceil((balance / months) * 100) / 100;
  return Math.ceil(((balance * r) / (1 - Math.pow(1 + r, -months))) * 100) / 100;
}

export function planPayments(input: PlanInput): PlanResult {
  const r = input.apr / 100 / 12;
  const monthly = input.monthly ?? paymentFor(input.balance, input.apr, input.months ?? 12);
  const empty = { monthly, months: 0, totalPaid: 0, totalInterest: 0, payoffDate: input.start, balances: [] };
  if (input.balance <= 0) return { ok: true, ...empty };
  if (monthly <= 0) return { ok: false, problem: "Enter a monthly payment above zero.", ...empty };
  if (r > 0 && monthly <= round2(input.balance * r)) {
    return {
      ok: false,
      problem: `A payment of ${monthly.toFixed(2)} does not cover the ${round2(input.balance * r).toFixed(2)} of interest added each month, so the balance never goes down.`,
      ...empty,
    };
  }
  let balance = input.balance;
  let paid = 0;
  let interest = 0;
  const balances: number[] = [];
  let n = 0;
  while (balance > 0.005 && n < 600) {
    const i = round2(balance * r);
    interest += i;
    balance = round2(balance + i);
    const pay = Math.min(monthly, balance);
    balance = round2(balance - pay);
    paid += pay;
    n++;
    balances.push(balance);
  }
  return {
    ok: balance <= 0.005,
    problem: balance > 0.005 ? "This would take more than 50 years." : undefined,
    monthly,
    months: n,
    totalPaid: round2(paid),
    totalInterest: round2(interest),
    payoffDate: addMonths(input.start, n - 1),
    balances,
  };
}
