import { z } from "zod";

export const MAX_CHARS = 60_000;

export const LANGUAGES = [
  { code: "en", label: "English" },
  { code: "es", label: "Español" },
  { code: "hi", label: "हिन्दी" },
  { code: "zh", label: "中文" },
  { code: "ar", label: "العربية" },
  { code: "fr", label: "Français" },
  { code: "pt", label: "Português" },
  { code: "bn", label: "বাংলা" },
  { code: "ta", label: "தமிழ்" },
  { code: "vi", label: "Tiếng Việt" },
  { code: "tl", label: "Tagalog" },
  { code: "ko", label: "한국어" },
] as const;

export const AnalyzeRequestSchema = z.object({
  text: z.string().min(20, "Add a little more text to analyze.").max(MAX_CHARS, "That document is too long. Try one section at a time."),
  redactionCount: z.number().int().nonnegative().default(0),
  language: z.string().max(8).default("en"),
  readingLevel: z.enum(["simple", "standard", "expert"]).default("standard"),
  useAi: z.boolean().default(true),
  /** Client's local date, so "today" matches the user. YYYY-MM-DD. */
  today: z.iso.date("Use a real date, as YYYY-MM-DD.").optional(),
});
export type AnalyzeRequest = z.infer<typeof AnalyzeRequestSchema>;
