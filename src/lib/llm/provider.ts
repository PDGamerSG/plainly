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
 *
 * Returns null when nothing is configured; callers then use the rules engine.
 */
export interface LlmProvider {
  name: "anthropic" | "openai-compatible";
  model: string;
  json<T>(args: { system: string; user: string; schema: z.ZodType<T>; maxTokens?: number }): Promise<T>;
}

export function getProvider(): LlmProvider | null {
  const pref = (process.env.LLM_PROVIDER ?? "auto").toLowerCase();
  if (pref === "none" || pref === "rules") return null;
  const hasAnthropic = Boolean(process.env.ANTHROPIC_API_KEY);
  const hasCompat = Boolean(process.env.OPENAI_COMPAT_BASE_URL && process.env.OPENAI_COMPAT_MODEL);
  if ((pref === "anthropic" || pref === "auto") && hasAnthropic) return anthropicProvider();
  if ((pref === "openai-compatible" || pref === "auto") && hasCompat) return compatProvider();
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
  const base = process.env.OPENAI_COMPAT_BASE_URL!.replace(/\/$/, "");
  const model = process.env.OPENAI_COMPAT_MODEL!;
  const key = process.env.OPENAI_COMPAT_API_KEY;
  return {
    name: "openai-compatible",
    model,
    async json<T>({ system, user, schema, maxTokens = 8000 }: { system: string; user: string; schema: z.ZodType<T>; maxTokens?: number }): Promise<T> {
      const res = await fetch(`${base}/chat/completions`, {
        method: "POST",
        headers: { "content-type": "application/json", ...(key ? { authorization: `Bearer ${key}` } : {}) },
        body: JSON.stringify({
          model,
          max_tokens: maxTokens,
          temperature: 0.2,
          response_format: { type: "json_object" },
          messages: [
            { role: "system", content: `${system}\n\nReply with one JSON object only, matching the requested shape.` },
            { role: "user", content: user },
          ],
        }),
        signal: AbortSignal.timeout(90_000),
      });
      if (!res.ok) throw new Error(`Model provider returned ${res.status}.`);
      const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
      const raw = data.choices?.[0]?.message?.content ?? "";
      const jsonText = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
      return schema.parse(JSON.parse(jsonText));
    },
  };
}
