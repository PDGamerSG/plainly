/**
 * Community scam graph in Neo4j. Reports link to the indicators they
 * mention (domains, sender domains, hashed phone numbers), so a new
 * message can be checked against everything people have flagged before,
 * and indicators that show up together reveal the same campaign.
 * Server-only. Turned on by NEO4J_URI and NEO4J_PASSWORD.
 *
 * Nothing a client sends is stored as-is:
 * - the verdict, score, signals and domains are recomputed here from the
 *   masked text, so a report cannot mark a message the engine calls safe;
 * - display strings are derived from the key or checked against a strict
 *   format, so a node cannot show text that differs from what it is;
 * - well-known real domains are dropped, so nobody can report a bank;
 * - phone fingerprints are re-hashed with a server-side secret, so the
 *   stored keys cannot be matched against a list of numbers offline.
 */

import { createHmac } from "node:crypto";
import neo4j, { type Driver } from "neo4j-driver";
import { z } from "zod";
import { analyzeWithRules } from "@/lib/analysis";
import { extractDomainIndicators, type IndicatorKind } from "@/lib/indicators";
import { MAX_CHARS } from "@/lib/analysis/request";
import { isTrustedDomain } from "@/lib/trusted-domains";

const CLIENT_PHONE_KEY = /^phone:[0-9a-f]{32}$/;
const DOMAIN_KEY = /^(domain|email):([a-z0-9-]+(?:\.[a-z0-9-]+)+)(\/[A-Za-z0-9_-]{1,40})?$/;
const PHONE_DISPLAY = /^••••\d{4}$/;

export const LookupSchema = z.object({
  keys: z
    .array(z.string().max(140).refine((k) => DOMAIN_KEY.test(k) || CLIENT_PHONE_KEY.test(k), "Invalid key"))
    .min(1)
    .max(12),
});

export const ReportSchema = z.object({
  /** The masked text the report is about. Verdict and domains come from it. */
  text: z.string().min(20).max(MAX_CHARS),
  /** Phone fingerprints computed in the browser (the server never sees numbers). */
  phones: z
    .array(z.object({ key: z.string().regex(CLIENT_PHONE_KEY), display: z.string().regex(PHONE_DISPLAY) }))
    .max(6)
    .default([]),
});

export interface GraphMatch {
  /** The key the client asked about. */
  key: string;
  kind: string;
  display: string;
  reports: number;
  lastSeen: string;
  related: { kind: string; display: string }[];
}

interface StoredIndicator {
  key: string;
  kind: IndicatorKind;
  display: string;
}

// Unset means the user's home database: newer Aura instances name it after the instance ID, not "neo4j".
const DB = () => process.env.NEO4J_DATABASE || undefined;
export const graphEnabled = () => Boolean(process.env.NEO4J_URI && process.env.NEO4J_PASSWORD);

function pepper(): string {
  // A dedicated secret is best; otherwise derive one from the database password,
  // which is already secret and server-only.
  return process.env.SCAM_GRAPH_SECRET || createHmac("sha256", process.env.NEO4J_PASSWORD ?? "").update("plainly-scam-graph").digest("hex");
}

/** Client phone key -> stored phone key. Domain keys pass through. */
export function storedKey(clientKey: string): string {
  if (!clientKey.startsWith("phone:")) return clientKey;
  return `phone:${createHmac("sha256", pepper()).update(clientKey).digest("hex").slice(0, 40)}`;
}

/** False for a real bank, government, carrier or platform domain, which is never stored or shown as reported. */
export function isReportable(key: string): boolean {
  const m = DOMAIN_KEY.exec(key);
  return !m || !isTrustedDomain(m[2]);
}

let driver: Driver | null = null;
let schemaReady: Promise<void> | null = null;

function getDriver(): Driver {
  if (!driver) {
    driver = neo4j.driver(
      process.env.NEO4J_URI!,
      neo4j.auth.basic(process.env.NEO4J_USERNAME || "neo4j", process.env.NEO4J_PASSWORD!),
      { disableLosslessIntegers: true, maxConnectionPoolSize: 5, connectionAcquisitionTimeout: 10_000 },
    );
  }
  return driver;
}

function ensureSchema(): Promise<void> {
  schemaReady ??= (async () => {
    const d = getDriver();
    await d.executeQuery("CREATE CONSTRAINT indicator_key IF NOT EXISTS FOR (i:Indicator) REQUIRE i.key IS UNIQUE", {}, { database: DB() });
    await d.executeQuery("CREATE CONSTRAINT signal_id IF NOT EXISTS FOR (s:Signal) REQUIRE s.id IS UNIQUE", {}, { database: DB() });
  })().catch((e) => {
    schemaReady = null;
    throw e;
  });
  return schemaReady;
}

export type ReportOutcome = { ok: true; id: string } | { ok: false; reason: string };

/** Verify a report against the text and store it. */
export async function recordReport(input: z.infer<typeof ReportSchema>): Promise<ReportOutcome> {
  const analysis = analyzeWithRules(input.text);
  if (analysis.scam.verdict === "likely_safe") return { ok: false, reason: "This message does not look suspicious, so it was not reported." };

  const masked = (input.text.match(/\[PHONE\]/g) ?? []).length;
  if (input.phones.length > masked) return { ok: false, reason: "The report does not match the message." };

  const indicators: StoredIndicator[] = [
    ...extractDomainIndicators(input.text).map((i) => ({ key: i.key, kind: i.kind, display: i.display })),
    ...input.phones.map((p) => ({ key: storedKey(p.key), kind: "phone" as const, display: p.display })),
  ].filter((i) => isReportable(i.key));
  if (!indicators.length) return { ok: false, reason: "There is nothing in this message to report." };

  await ensureSchema();
  const { records } = await getDriver().executeQuery(
    `CREATE (r:Report {id: randomUUID(), at: datetime(), verdict: $verdict, score: $score, docType: $docType})
     WITH r
     FOREACH (s IN $signals | MERGE (g:Signal {id: s}) MERGE (r)-[:SHOWS]->(g))
     WITH r
     UNWIND $indicators AS ind
     MERGE (i:Indicator {key: ind.key})
       ON CREATE SET i.kind = ind.kind, i.display = ind.display, i.firstSeen = datetime()
     SET i.lastSeen = datetime(), i.reports = coalesce(i.reports, 0) + 1
     MERGE (r)-[:MENTIONS]->(i)
     RETURN DISTINCT r.id AS id`,
    {
      verdict: analysis.scam.verdict,
      score: Math.round(analysis.scam.score),
      docType: analysis.docType,
      signals: analysis.scam.signals.map((s) => s.id),
      indicators,
    },
    { database: DB() },
  );
  return { ok: true, id: records[0]?.get("id") as string };
}

export async function lookup(clientKeys: string[]): Promise<GraphMatch[]> {
  // Reports stored before the list of trusted domains existed may still name one.
  const keys = clientKeys.filter(isReportable);
  if (!keys.length) return [];
  await ensureSchema();
  const pairs = keys.map((k) => ({ client: k, stored: storedKey(k) }));
  const storedKeys = pairs.map((p) => p.stored);
  // Counts and dates live on the indicator node, and related indicators come
  // from a bounded sample of recent reports, so a popular indicator costs the
  // same to look up as a rare one.
  const { records } = await getDriver().executeQuery(
    `UNWIND $pairs AS p
     MATCH (i:Indicator {key: p.stored})
     CALL {
       WITH i
       MATCH (i)<-[:MENTIONS]-(r:Report)
       WITH r ORDER BY r.at DESC LIMIT 50
       MATCH (r)-[:MENTIONS]->(o:Indicator)
       WHERE NOT o.key IN $storedKeys
       WITH DISTINCT o LIMIT 20
       RETURN collect({key: o.key, kind: o.kind, display: o.display}) AS related
     }
     RETURN p.client AS key, i.kind AS kind, i.display AS display,
            coalesce(i.reports, COUNT { (i)<-[:MENTIONS]-(:Report) }) AS reports,
            toString(i.lastSeen) AS lastSeen, related
     ORDER BY reports DESC`,
    { pairs, storedKeys },
    { database: DB(), routing: neo4j.routing.READ },
  );
  return records.map((r) => ({
    key: r.get("key"),
    kind: r.get("kind"),
    display: r.get("display"),
    reports: r.get("reports"),
    lastSeen: r.get("lastSeen"),
    related: (r.get("related") as StoredIndicator[])
      .filter((o) => isReportable(o.key))
      .slice(0, 5)
      .map(({ kind, display }) => ({ kind, display })),
  }));
}

export async function totals(): Promise<{ reports: number }> {
  await ensureSchema();
  const { records } = await getDriver().executeQuery("MATCH (r:Report) RETURN count(r) AS reports", {}, {
    database: DB(),
    routing: neo4j.routing.READ,
  });
  return { reports: records[0]?.get("reports") ?? 0 };
}
