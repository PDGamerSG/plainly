/**
 * Scores the rules engine against eval/corpus.json.
 *
 *   npm run eval                      dev split, aggregates
 *   npm run eval -- --show            dev split, plus each dev item that missed
 *   npm run eval -- --split all       both splits, aggregates only
 *   npm run eval -- --split all --out eval/final.json
 *   npm run eval -- --set dev2 --show another set in this folder, all of it open
 *
 * The test split is held out: this script never prints its items, only totals.
 * It runs the TypeScript sources directly (Node 22.18+ strips the types), so it
 * needs no build step and no extra packages.
 */
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { registerHooks } from "node:module";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const root = path.resolve(import.meta.dirname, "..");

// The sources use bundler-style imports: "@/lib/x" and "./x" without an extension.
registerHooks({
  resolve(specifier, context, next) {
    const base = specifier.startsWith("@/")
      ? path.join(root, "src", specifier.slice(2))
      : specifier.startsWith(".") && context.parentURL?.startsWith("file:")
        ? path.resolve(path.dirname(fileURLToPath(context.parentURL)), specifier)
        : null;
    if (base) {
      const file = [`${base}.ts`, path.join(base, "index.ts")].find((f) => existsSync(f));
      if (file) return { url: pathToFileURL(file).href, format: "module-typescript", shortCircuit: true };
    }
    return next(specifier, context);
  },
});

const { redact, analyzeWithRules } = await import("@/lib/analysis");

const TODAY = "2026-12-22";
const NOW = new Date(2026, 11, 22, 12);

const args = process.argv.slice(2);
const option = (name) => (args.includes(name) ? args[args.indexOf(name) + 1] : undefined);
const split = option("--split") ?? "dev";
const set = option("--set") ?? "corpus";
const out = option("--out");
const show = args.includes("--show");
if (!["dev", "test", "all"].includes(split)) throw new Error("--split must be dev, test or all");
if (show && split !== "dev") throw new Error("--show works on the dev split only. Test items stay unseen.");

/** The amount and date the report puts first, chosen the way AtAGlance in report-overview.tsx does. */
function headline(a) {
  const due = a.money.filter((m) => m.kind === "due" && m.currency !== "%").sort((x, y) => y.amount - x.amount)[0];
  const upcoming = a.deadlines.filter((d) => d.date >= TODAY);
  const next = upcoming.find((d) => d.severity === "high") ?? upcoming[0];
  return { amount: due?.amount ?? null, currency: due?.currency ?? null, deadline: next?.date ?? null };
}

const ratio = (rows, test) => {
  const hit = rows.filter(test).length;
  return { hit, of: rows.length, rate: rows.length ? Math.round((hit / rows.length) * 1000) / 1000 : null };
};

const checks = {
  amountRight: (r) => r.amount === r.item.amountDue && r.currency === r.item.currency,
  deadlineRight: (r) => r.deadline === r.item.deadline,
};

function score(rows) {
  const scams = rows.filter((r) => r.item.isScam);
  const real = rows.filter((r) => !r.item.isScam);
  const falseAlarm = (r) => r.verdict === "likely_scam";
  return {
    items: rows.length,
    scamRecall: ratio(scams, (r) => r.verdict === "likely_scam"),
    scamWarned: ratio(scams, (r) => r.verdict !== "likely_safe"),
    falseAlarmGenuine: ratio(rows.filter((r) => r.item.group === "genuine"), falseAlarm),
    falseAlarmDocument: ratio(rows.filter((r) => r.item.group === "document"), falseAlarm),
    cautionOnReal: ratio(real, (r) => r.verdict === "be_careful"),
    // Amounts and dates are scored on real items only. For a scam the report leads with the warning.
    amountExact: ratio(real.filter((r) => r.item.amountDue !== null), checks.amountRight),
    noAmountSpecificity: ratio(real.filter((r) => r.item.amountDue === null), (r) => r.amount === null),
    deadlineExact: ratio(real.filter((r) => r.item.deadline !== null), checks.deadlineRight),
    noDeadlineSpecificity: ratio(real.filter((r) => r.item.deadline === null), (r) => r.deadline === null),
  };
}

const corpus = JSON.parse(readFileSync(path.join(root, "eval", `${set}.json`), "utf8"));
const rows = corpus
  .filter((i) => split === "all" || i.split === split)
  .map((item) => {
    const masked = redact(item.text);
    const a = analyzeWithRules(masked.text, { now: NOW, redactionCount: masked.redactions.length });
    return { item, a, masked: masked.text, verdict: a.scam.verdict, ...headline(a) };
  });

const result = { today: TODAY, splits: {} };
for (const s of ["dev", "test"]) {
  const part = rows.filter((r) => r.item.split === s);
  if (part.length) result.splits[s] = score(part);
}

for (const [name, totals] of Object.entries(result.splits)) {
  console.log(`\n${name} (${totals.items} items)`);
  for (const [metric, v] of Object.entries(totals)) {
    if (metric !== "items") console.log(`  ${metric.padEnd(22)} ${String(v.hit).padStart(3)}/${String(v.of).padEnd(3)} ${(v.rate * 100).toFixed(1)}%`);
  }
}

if (show) {
  for (const r of rows) {
    const misses = [];
    if (r.item.isScam && r.verdict !== "likely_scam") misses.push(`missed scam: ${r.verdict} ${r.a.scam.score}`);
    if (!r.item.isScam && r.verdict !== "likely_safe") misses.push(`false warning: ${r.verdict} ${r.a.scam.score}`);
    if (!r.item.isScam && (r.item.amountDue === null ? r.amount !== null : !checks.amountRight(r)))
      misses.push(`amount ${r.amount} ${r.currency}, expected ${r.item.amountDue} ${r.item.currency}`);
    if (!r.item.isScam && !checks.deadlineRight(r)) misses.push(`deadline ${r.deadline}, expected ${r.item.deadline}`);
    if (!misses.length) continue;
    console.log(`\n--- ${r.item.id} (${r.item.group})\n  ${misses.join("\n  ")}`);
    if (r.a.scam.signals.length) console.log(`  signals: ${r.a.scam.signals.map((s) => `${s.id}+${s.weight}`).join(" ")}`);
    console.log(r.masked.replace(/^/gm, "  | "));
  }
}

if (out) {
  writeFileSync(path.resolve(root, out), JSON.stringify(result, null, 2) + "\n");
  console.log(`\nSaved ${out}`);
}
