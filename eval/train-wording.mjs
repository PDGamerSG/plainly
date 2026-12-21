/**
 * Learns the word weights in src/lib/analysis/wording-weights.ts from the open
 * texts in this folder and the scam library.
 *
 *   node eval/train-wording.mjs          leave-one-set-out scores only
 *   node eval/train-wording.mjs --write  also saves the weights
 *
 * eval/corpus.json and eval/batch6.json are not used, so they stay an outside check.
 * Plain logistic regression with a fixed number of steps: the same texts always
 * give the same weights.
 */
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { root } from "./resolve.mjs";

const { redact } = await import("@/lib/analysis");
const { mentionsStake, wordingTokens } = await import("@/lib/analysis/wording");
const { SCAMS } = await import("@/lib/scam-library");

const MIN_TEXTS = 3;
const STEPS = 80;
const DECAY = 0.01;

const read = (file) => JSON.parse(readFileSync(path.join(root, "eval", file), "utf8"));
const sets = { library: SCAMS.map((s) => ({ text: s.example, isScam: true })) };
for (const p of read("probes.json")) (sets[p.id.replace(/-\d+$/, "")] ??= []).push(p);
for (const name of ["dev2", "batch3", "batch4", "batch5"]) sets[name] = read(`${name}.json`);
const rows = Object.entries(sets).flatMap(([set, items]) =>
  items.map((i) => ({ set, scam: i.isScam ? 1 : 0, stake: mentionsStake(i.text), tokens: [...wordingTokens(redact(i.text).text)] })),
);

function train(data) {
  const seen = new Map();
  for (const r of data) for (const t of r.tokens) seen.set(t, (seen.get(t) ?? 0) + 1);
  const texts = data.map((r) => ({ scam: r.scam, tokens: r.tokens.filter((t) => seen.get(t) >= MIN_TEXTS) }));
  const share = texts.filter((r) => r.scam).length / texts.length;
  const weights = new Map();
  let bias = 0;
  for (let step = 0; step < STEPS; step++) {
    const grad = new Map();
    let biasGrad = 0;
    for (const r of texts) {
      const scale = 1 / Math.sqrt(r.tokens.length || 1);
      const z = r.tokens.reduce((a, t) => a + (weights.get(t) ?? 0) * scale, bias);
      // Scams and genuine texts count the same in total, although there are fewer scams.
      const error = (r.scam - 1 / (1 + Math.exp(-z))) * (0.5 / (r.scam ? share : 1 - share));
      biasGrad += error;
      for (const t of r.tokens) grad.set(t, (grad.get(t) ?? 0) + error * scale);
    }
    const rate = 4 / Math.sqrt(1 + step / 20);
    bias += (rate * biasGrad) / texts.length;
    for (const [t, g] of grad) weights.set(t, (weights.get(t) ?? 0) + rate * ((10 * g) / texts.length - DECAY * (weights.get(t) ?? 0)));
  }
  return { bias, weights };
}

function score({ bias, weights }, tokens) {
  const known = tokens.filter((t) => weights.has(t));
  return bias + known.reduce((a, t) => a + weights.get(t), 0) / Math.sqrt(known.length || 1);
}

const unseen = Object.keys(sets)
  .filter((s) => s !== "library")
  .flatMap((held) => {
    const model = train(rows.filter((r) => r.set !== held));
    return rows.filter((r) => r.set === held).map((r) => ({ ...r, z: score(model, r.tokens) }));
  });
for (const limit of [0.6, 0.8, 1, 1.2, 1.5]) {
  const over = (scam) => `${unseen.filter((r) => r.scam === scam && r.stake && r.z > limit).length}/${unseen.filter((r) => r.scam === scam).length}`;
  console.log(`threshold ${limit}: scams ${over(1)}, genuine ${over(0)}`);
}

if (process.argv.includes("--write")) {
  const { bias, weights } = train(rows);
  const list = [...weights].map(([t, w]) => [t, Math.round(w * 100) / 100]).filter(([, w]) => w !== 0).sort(([a], [b]) => (a < b ? -1 : 1));
  writeFileSync(
    path.join(root, "src/lib/analysis/wording-weights.ts"),
    `/** Written by eval/train-wording.mjs. Do not edit by hand. */\nexport const BIAS = ${bias.toFixed(3)};\nexport const WEIGHTS: Record<string, number> = ${JSON.stringify(Object.fromEntries(list))};\n`,
  );
  console.log(`Saved ${list.length} weights`);
}
