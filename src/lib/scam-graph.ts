/**
 * Community scam graph in Neo4j. Reports link to the indicators they
 * mention (domains, sender domains, hashed phone numbers), so a new
 * message can be checked against everything people have flagged before,
 * and indicators that show up together reveal the same campaign.
 * Server-only. Turned on by NEO4J_URI and NEO4J_PASSWORD.
 */

import neo4j, { type Driver } from "neo4j-driver";
import { z } from "zod";

export const IndicatorSchema = z.object({
  kind: z.enum(["domain", "email_domain", "phone"]),
  key: z.string().regex(/^(domain|email|phone):[a-z0-9.-]{3,120}$/),
  display: z.string().max(120),
});

export const ReportSchema = z.object({
  indicators: z.array(IndicatorSchema).min(1).max(12),
  signals: z.array(z.string().regex(/^[a-z_]{2,40}$/)).max(20),
  verdict: z.enum(["likely_safe", "be_careful", "likely_scam"]),
  score: z.number().min(0).max(100),
  docType: z.string().max(40),
});

export const LookupSchema = z.object({ keys: z.array(IndicatorSchema.shape.key).min(1).max(12) });

export interface GraphMatch {
  key: string;
  kind: string;
  display: string;
  reports: number;
  lastSeen: string;
  related: { kind: string; display: string }[];
}

const DB = () => process.env.NEO4J_DATABASE || "neo4j";
export const graphEnabled = () => Boolean(process.env.NEO4J_URI && process.env.NEO4J_PASSWORD);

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

export async function recordReport(input: z.infer<typeof ReportSchema>): Promise<string> {
  await ensureSchema();
  const { records } = await getDriver().executeQuery(
    `CREATE (r:Report {id: randomUUID(), at: datetime(), verdict: $verdict, score: $score, docType: $docType})
     WITH r
     FOREACH (s IN $signals | MERGE (g:Signal {id: s}) MERGE (r)-[:SHOWS]->(g))
     WITH r
     UNWIND $indicators AS ind
     MERGE (i:Indicator {key: ind.key})
       ON CREATE SET i.kind = ind.kind, i.display = ind.display, i.firstSeen = datetime()
     SET i.lastSeen = datetime()
     MERGE (r)-[:MENTIONS]->(i)
     RETURN DISTINCT r.id AS id`,
    { ...input, score: Math.round(input.score) },
    { database: DB() },
  );
  return records[0]?.get("id") as string;
}

export async function lookup(keys: string[]): Promise<GraphMatch[]> {
  await ensureSchema();
  const { records } = await getDriver().executeQuery(
    `UNWIND $keys AS k
     MATCH (i:Indicator {key: k})<-[:MENTIONS]-(r:Report)
     WITH i, count(DISTINCT r) AS reports, max(r.at) AS last, collect(DISTINCT r) AS rs
     OPTIONAL MATCH (r2:Report)-[:MENTIONS]->(other:Indicator)
       WHERE r2 IN rs AND NOT other.key IN $keys
     WITH i, reports, last, collect(DISTINCT {kind: other.kind, display: other.display}) AS related
     RETURN i.key AS key, i.kind AS kind, i.display AS display, reports, toString(last) AS lastSeen,
            [x IN related WHERE x.display IS NOT NULL][0..5] AS related
     ORDER BY reports DESC`,
    { keys },
    { database: DB(), routing: neo4j.routing.READ },
  );
  return records.map((r) => ({
    key: r.get("key"),
    kind: r.get("kind"),
    display: r.get("display"),
    reports: r.get("reports"),
    lastSeen: r.get("lastSeen"),
    related: r.get("related"),
  }));
}

export async function totals(): Promise<{ reports: number; indicators: number }> {
  await ensureSchema();
  const { records } = await getDriver().executeQuery(
    `MATCH (r:Report) WITH count(r) AS reports
     MATCH (i:Indicator) RETURN reports, count(i) AS indicators`,
    {},
    { database: DB(), routing: neo4j.routing.READ },
  );
  return { reports: records[0]?.get("reports") ?? 0, indicators: records[0]?.get("indicators") ?? 0 };
}
