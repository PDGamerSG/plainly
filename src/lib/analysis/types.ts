import { z } from "zod";

export const DOC_TYPES = [
  "medical_bill",
  "insurance",
  "lease",
  "loan_credit",
  "utility_bill",
  "tax_government",
  "employment",
  "subscription_contract",
  "legal_notice",
  "message",
  "other",
] as const;

export const DocTypeSchema = z.enum(DOC_TYPES);
export type DocType = z.infer<typeof DocTypeSchema>;

export const DOC_TYPE_LABELS: Record<DocType, string> = {
  medical_bill: "Medical bill",
  insurance: "Insurance document",
  lease: "Lease or rental agreement",
  loan_credit: "Loan or credit agreement",
  utility_bill: "Utility or service bill",
  tax_government: "Tax or government notice",
  employment: "Employment document",
  subscription_contract: "Subscription or service contract",
  legal_notice: "Legal or collections notice",
  message: "Email or text message",
  other: "Document",
};

export const SeveritySchema = z.enum(["high", "medium", "low"]);
export type Severity = z.infer<typeof SeveritySchema>;

/** Where in the (redacted) text a finding came from. */
export const EvidenceSchema = z.object({
  quote: z.string(),
  start: z.number().int().nonnegative().optional(),
  end: z.number().int().nonnegative().optional(),
});
export type Evidence = z.infer<typeof EvidenceSchema>;

export const MoneySchema = z.object({
  id: z.string(),
  label: z.string(),
  amount: z.number(),
  currency: z.string(),
  kind: z.enum(["due", "charge", "credit", "fee", "rate", "limit", "other"]),
  evidence: EvidenceSchema,
});
export type MoneyItem = z.infer<typeof MoneySchema>;

export const DeadlineSchema = z.object({
  id: z.string(),
  /** ISO date (YYYY-MM-DD). */
  date: z.string(),
  label: z.string(),
  severity: SeveritySchema,
  evidence: EvidenceSchema,
});
export type Deadline = z.infer<typeof DeadlineSchema>;

export const RiskSchema = z.object({
  id: z.string(),
  rule: z.string(),
  title: z.string(),
  explanation: z.string(),
  severity: SeveritySchema,
  suggestion: z.string().optional(),
  evidence: EvidenceSchema,
});
export type Risk = z.infer<typeof RiskSchema>;

export const ScamSignalSchema = z.object({
  id: z.string(),
  title: z.string(),
  weight: z.number(),
  evidence: EvidenceSchema,
});
export type ScamSignal = z.infer<typeof ScamSignalSchema>;

export const ScamSchema = z.object({
  score: z.number().min(0).max(100),
  verdict: z.enum(["likely_safe", "be_careful", "likely_scam"]),
  signals: z.array(ScamSignalSchema),
});
export type ScamAssessment = z.infer<typeof ScamSchema>;

export const ActionSchema = z.object({
  id: z.string(),
  text: z.string(),
  priority: SeveritySchema,
  dueDate: z.string().optional(),
});
export type ActionItem = z.infer<typeof ActionSchema>;

export const FactSchema = z.object({ label: z.string(), value: z.string() });
export type Fact = z.infer<typeof FactSchema>;

export const AnalysisSchema = z.object({
  docType: DocTypeSchema,
  title: z.string(),
  summary: z.string(),
  bottomLine: z.string(),
  facts: z.array(FactSchema),
  money: z.array(MoneySchema),
  deadlines: z.array(DeadlineSchema),
  risks: z.array(RiskSchema),
  scam: ScamSchema,
  actions: z.array(ActionSchema),
  questions: z.array(z.string()),
  /** Which engines contributed. */
  sources: z.array(z.enum(["rules", "ai"])),
  model: z.string().optional(),
  language: z.string().default("en"),
  readingLevel: z.enum(["simple", "standard", "expert"]).default("standard"),
  stats: z.object({
    words: z.number(),
    redactions: z.number(),
    readingMinutes: z.number(),
  }),
});
export type Analysis = z.infer<typeof AnalysisSchema>;

export type ReadingLevel = Analysis["readingLevel"];
