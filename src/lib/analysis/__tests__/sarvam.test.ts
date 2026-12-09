import { afterEach, describe, expect, it, vi } from "vitest";
import { chunk, speak, toSarvamCode, transcribe, translate } from "@/lib/sarvam";

afterEach(() => vi.unstubAllGlobals());

describe("sarvam helpers", () => {
  it("chunks long text under the limit without losing words", () => {
    const text = Array.from({ length: 80 }, (_, i) => `Sentence number ${i} is here.`).join(" ");
    const parts = chunk(text, 200);
    expect(parts.every((p) => p.length <= 200)).toBe(true);
    expect(parts.join(" ").replace(/\s+/g, " ")).toBe(text);
  });

  it("maps short codes", () => {
    expect(toSarvamCode("hi")).toBe("hi-IN");
    expect(toSarvamCode("fr")).toBeUndefined();
  });

  it("calls translate, text-to-speech and speech-to-text with the key header", async () => {
    process.env.SARVAM_API_KEY = "test-key";
    const calls: { url: string; init: RequestInit }[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (url: string, init: RequestInit) => {
        calls.push({ url, init });
        const body = url.endsWith("/translate")
          ? { translated_text: "नमस्ते" }
          : url.endsWith("/text-to-speech")
            ? { audios: ["UklGRg=="] }
            : { transcript: "क्या मैं रद्द कर सकता हूँ", language_code: "hi-IN" };
        return new Response(JSON.stringify(body), { status: 200 });
      }),
    );
    expect(await translate("Hello", "hi-IN")).toBe("नमस्ते");
    expect(await speak("नमस्ते", "hi-IN")).toEqual(["UklGRg=="]);
    expect((await transcribe(new Blob(["x"]), "q.webm")).language).toBe("hi-IN");
    expect(calls.map((c) => new URL(c.url).pathname)).toEqual(["/translate", "/text-to-speech", "/speech-to-text"]);
    for (const c of calls) expect((c.init.headers as Record<string, string>)["api-subscription-key"]).toBe("test-key");
    const tBody = JSON.parse(String(calls[0].init.body));
    expect(tBody).toMatchObject({ target_language_code: "hi-IN", source_language_code: "en-IN" });
    delete process.env.SARVAM_API_KEY;
  });

  it("surfaces API errors", async () => {
    process.env.SARVAM_API_KEY = "test-key";
    vi.stubGlobal("fetch", vi.fn(async () => new Response("bad key", { status: 403 })));
    await expect(translate("Hello", "ta-IN")).rejects.toThrow(/403/);
    delete process.env.SARVAM_API_KEY;
  });
});
