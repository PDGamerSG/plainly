import { afterEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";
import { extractJson, getProvider } from "@/lib/llm/provider";

const KEYS = ["LLM_PROVIDER", "ANTHROPIC_API_KEY", "OPENAI_COMPAT_BASE_URL", "OPENAI_COMPAT_MODEL", "SARVAM_API_KEY"];
afterEach(() => {
  vi.unstubAllGlobals();
  for (const k of KEYS) delete process.env[k];
});

describe("model providers", () => {
  it("uses Sarvam's chat model when only a Sarvam key is set", async () => {
    for (const k of KEYS) delete process.env[k];
    process.env.SARVAM_API_KEY = "sk-test";
    const p = getProvider()!;
    expect(p.name).toBe("sarvam");
    expect(p.model).toBe("sarvam-105b");

    let sent: { url: string; init: RequestInit } | null = null;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        sent = { url, init };
        return Response.json({ choices: [{ message: { content: '<think>plan</think>\n```json\n{"answer":"ठीक है"}\n```' } }] });
      }),
    );
    const out = await p.json({ system: "s", user: "u", schema: z.object({ answer: z.string() }), maxTokens: 16000 });
    expect(out.answer).toBe("ठीक है");
    expect(sent!.url).toBe("https://api.sarvam.ai/v1/chat/completions");
    expect((sent!.init.headers as Record<string, string>)["api-subscription-key"]).toBe("sk-test");
    const body = JSON.parse(String(sent!.init.body));
    expect(body.max_tokens).toBe(4000);
    expect(body.reasoning_effort).toBe("low");
  });

  it("prefers Claude, then an OpenAI-compatible endpoint, then Sarvam", () => {
    process.env.SARVAM_API_KEY = "s";
    process.env.OPENAI_COMPAT_BASE_URL = "https://x/v1";
    process.env.OPENAI_COMPAT_MODEL = "m";
    expect(getProvider()!.name).toBe("openai-compatible");
    process.env.ANTHROPIC_API_KEY = "a";
    expect(getProvider()!.name).toBe("anthropic");
    process.env.LLM_PROVIDER = "sarvam";
    expect(getProvider()!.name).toBe("sarvam");
  });

  it("extracts JSON from fenced or noisy replies", () => {
    expect(extractJson('Sure! {"a":1} done')).toEqual({ a: 1 });
    expect(() => extractJson("no json here")).toThrow();
  });
});

describe("sarvam retry", () => {
  it("retries without reasoning when the reply is cut off", async () => {
    process.env.SARVAM_API_KEY = "sk-test";
    const bodies: Record<string, unknown>[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (_url: string, init: RequestInit) => {
        const body = JSON.parse(String(init.body));
        bodies.push(body);
        return bodies.length === 1
          ? Response.json({ choices: [{ finish_reason: "length", message: { content: '{"answer":"अधू' } }] })
          : Response.json({ choices: [{ finish_reason: "stop", message: { content: '{"answer":"पूरा"}' } }] });
      }),
    );
    const out = await getProvider()!.json({ system: "s", user: "u", schema: z.object({ answer: z.string() }) });
    expect(out.answer).toBe("पूरा");
    expect(bodies[0].reasoning_effort).toBe("low");
    expect(bodies[1].reasoning_effort).toBeNull();
  });
});
