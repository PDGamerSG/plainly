/** Reads a number the way people type it: "$38,000", "24.99%", "38k", "₹ 1,20,000". Null when there is none. */
export function readNumber(typed: string): number | null {
  const m = /^[^\d.-]*(\d[\d,\s]*(?:\.\d+)?|\.\d+)\s*(k|lakh)?\b[^\d]*$/i.exec(typed.trim());
  if (!m) return null;
  const n = Number(m[1].replace(/[,\s]/g, "")) * (m[2] ? (m[2].toLowerCase() === "k" ? 1_000 : 100_000) : 1);
  return Number.isFinite(n) ? n : null;
}
