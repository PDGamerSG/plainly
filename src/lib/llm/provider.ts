import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import type { z } from "zod";

/**
 * One interface over the model providers Plainly can use.
 *
 * - "anthropic": Claude through the official SDK with structured outputs.
 * - "openai-compatible": any endpoint that speaks the Chat Completions API
 *   (Groq, Cerebras, Gemini's OpenAI endpoint, OpenRouter, Llama API, Ollama).
 *   Several of these have free tiers.
 * - "sarvam": Sarvam AI's own chat model (sarvam-105b), strong in Indian
 *   languages. Uses the same SARVAM_API_KEY as translation and voice.
 *
 * Returns null when nothing is configured; callers then use the rules engine.
 */
export interface LlmProvider {
  name: "anthropic" | "openai-compatible" | "sarvam";
  model: string;
  json<T>(args: { system: string; user: string; schema: z.ZodType<T>; maxTokens?: number }): Promise<T>;
}

export function getProvider(): LlmProvider | null {
  const pref = (process.env.LLM_PROVIDER ?? "auto").toLowerCase();
  if (pref === "none" || pref === "rules") return null;
  const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY);
  const hasCompat = Boolean(process.env.OPENAI_COMPAT_BASE_URL && process.env.OPENAI_COMPAT_MODEL);
  const hasSarvam = Boolean(process.env.SARVAM_API_KEY);
  if ((pref === "anthropic" || pref === "auto") && hasAnthropic) return anthropicProvider();
  if ((pref === "openai-compatible" || pref === "auto") && hasCompat) return compatProvider();
  if ((pref === "sarvam" || pref === "auto") && hasSarvam) return sarvamProvider();
  return null;
}

export function providerStatus() {
  const p = getProvider();
  return {
    ai: p ? { provider: p.name, model: p.model } : null,
    wolfram: Boolean(process.env.WOLFRAM_APP_ID),
    sarvam: Boolean(process.env.SARVAM_API_KEY),
    scamGraph: Boolean(process.env.NEO4J_URI && process.env.NEO4J_PASSWORD),
  };
}

function anthropicProvider(): LlmProvider {
  const model = process.env.ANTHROPIC_MODEL || "claude-opus-5-5";
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY, baseURL: process.env.PLAINLY_ANTHROPIC_BASE_URL || undefined });
  const effort = (process.env.ANTHROPIC_EFFORT as "low" | "medium" | "high" | undefined) ?? "low";
  return {
    name: "anthropic",
    model,
    async json<T>({ system, user, schema, maxTokens = 16000 }: { system: string; user: string; schema: z.ZodType<T>; maxTokens?: number }): Promise<T> {
      const response = await client.beta.messages.parse({
        model,
        max_tokens: maxTokens,
        system,
        messages: [{ role: "user", content: user }],
        output_config: { effort, format: betaZodOutputFormat(schema) },
        // On a policy decline, the API retries on a suitable fallback model inside the same call.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
      });
      if (response.stop_reason === "refusal") throw new Error("The model declined this request.");
      if (!response.parsed_output) throw new Error("The model returned an unreadable answer.");
      return response.parsed_output as T;
    },
  };
}

function compatProvider(): LlmProvider {
  const key = process.env.OPENAI_COMPAT_API_KEY;
  return chatJsonProvider({
    name: "openai-compatible",
    base: process.env.OPENAI_COMPAT_BASE_URL!,
    model: process.env.OPENAI_COMPAT_MODEL!,
    headers: key ? { authorization: `Bearer ${key}` } : {},
  });
}

function sarvamProvider(): LlmProvider {
  return chatJsonProvider({
    name: "sarvam",
    base: process.env.SARVAM_CHAT_BASE_URL || `${(process.env.SARVAM_BASE_URL || "https://api.sarvam.ai").replace(/\/$/, "")}/v1`,
    model: process.env.SARVAM_CHAT_MODEL || "sarvam-105b",
    headers: { "api-subscription-key": process.env.SARVAM_API_KEY ?? "" },
    // Reasoning tokens count toward max_tokens, and plan ceilings start at 4096.
    maxTokensCap: Number(process.env.SARVAM_MAX_TOKENS) || 4000,
    extra: { reasoning_effort: "low" },
    // Long answers in Indian languages can run out of tokens while the model is
    // still thinking; the retry turns thinking off so the whole budget is the answer.
    retryExtra: { reasoning_effort: null },
  });
}

/** Shared Chat Completions client that asks for a JSON object and validates it. */
function chatJsonProvider(cfg: {
  name: LlmProvider["name"];
  base: string;
  model: string;
  headers: Record<string, string>;
  maxTokensCap?: number;
  extra?: Record<string, unknown>;
  /** Overrides for one retry when the reply is cut off or is not valid JSON. */
  retryExtra?: Record<string, unknown>;
}): LlmProvider {
  const base = cfg.base.replace(/\/$/, "");
  return {
    name: cfg.name,
    model: cfg.model,
    async json<T>({ system, user, schema, maxTokens = 8000 }: { system: string; user: string; schema: z.ZodType<T>; maxTokens?: number }): Promise<T> {
      const call = async (extra: Record<string, unknown> | undefined) => {
        const res = await fetch(`${base}/chat/completions`, {
          method: "POST",
          headers: { "content-type": "application/json", ...cfg.headers },
          body: JSON.stringify({
            model: cfg.model,
            max_tokens: cfg.maxTokensCap ? Math.min(maxTokens, cfg.maxTokensCap) : maxTokens,
            temperature: 0.2,
            response_format: { type: "json_object" },
            ...extra,
            messages: [
              { role: "system", content: `${system}\n\nReply with one JSON object only, matching the requested shape.` },
              { role: "user", content: user },
            ],
          }),
          signal: AbortSignal.timeout(90_000),
        });
        if (!res.ok) throw new Error(`Model provider returned ${res.status}: ${(await res.text().catch(() => "")).slice(0, 200)}`);
        const data = (await res.json()) as { choices?: { finish_reason?: string; message?: { content?: string | null } }[] };
        const choice = data.choices?.[0];
        const content = choice?.message?.content ?? "";
        if (choice?.finish_reason === "length") throw new Error(`Reply cut off at the token limit (${content.length} characters of answer).`);
        return schema.parse(extractJson(content));
      };
      try {
        return await call(cfg.extra);
      } catch (err) {
        if (!cfg.retryExtra) throw err;
        console.warn(`${cfg.name}: retrying without reasoning after: ${err instanceof Error ? err.message : err}`);
        return call({ ...cfg.extra, ...cfg.retryExtra });
      }
    },
  };
}

/** The first JSON object in a reply, ignoring code fences or a stray <think> block. */
export function extractJson(raw: string): unknown {
  const text = raw.replace(/<think>[\s\S]*?<\/think>/g, "");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end <= start) throw new Error("The model did not return JSON.");
  return JSON.parse(text.slice(start, end + 1));
}
