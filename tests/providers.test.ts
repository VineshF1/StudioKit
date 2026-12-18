import { afterEach, describe, expect, it, vi } from "vitest";
import { ProviderError } from "@/lib/errors";
import { createGeminiProvider } from "@/lib/providers/gemini";
import { createProviderChainFromEnv, createProviderFromEnv, selectProviderId } from "@/lib/providers/index";
import { createOpenAICompatibleProvider } from "@/lib/providers/openai-compatible";
import type { GenerateParams } from "@/lib/providers/types";

const params: GenerateParams = {
  system: "system text",
  user: "user text",
  maxOutputTokens: 1200,
  temperature: 0.8,
  signal: new AbortController().signal,
};

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function textResponse(body: string, status = 200): Response {
  return new Response(body, { status, headers: { "Content-Type": "text/plain" } });
}

async function expectProviderError(promise: Promise<unknown>, kind: string) {
  try {
    await promise;
    throw new Error("expected ProviderError");
  } catch (error) {
    expect(error).toBeInstanceOf(ProviderError);
    expect((error as ProviderError).kind).toBe(kind);
  }
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("createOpenAICompatibleProvider", () => {
  const makeProvider = () =>
    createOpenAICompatibleProvider({
      id: "nvidia",
      label: "Test AI",
      baseUrl: "https://example.test/v1",
      apiKey: "test-key",
      model: "test/model",
    });

  it("sends a strict json_schema request and returns the message text", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ choices: [{ message: { content: '{"titles":[]}' }, finish_reason: "stop" }] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await makeProvider().generate(params);
    expect(result.text).toBe('{"titles":[]}');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://example.test/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer test-key");
    const sent = JSON.parse(init.body as string);
    expect(sent.model).toBe("test/model");
    expect(sent.messages).toEqual([
      { role: "system", content: "system text" },
      { role: "user", content: "user text" },
    ]);
    expect(sent.response_format.type).toBe("json_schema");
    expect(sent.response_format.json_schema.strict).toBe(true);
  });

  it("falls back to json_object when json_schema is rejected", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(textResponse('{"error":"response_format json_schema is not supported"}', 400))
      .mockResolvedValueOnce(jsonResponse({ choices: [{ message: { content: '{"ok":true}' } }] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await makeProvider().generate(params);
    expect(result.text).toBe('{"ok":true}');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(secondBody.response_format).toEqual({ type: "json_object" });
  });

  it("falls back to prompt-only output when both JSON modes are rejected", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(textResponse("response_format unsupported", 400))
      .mockResolvedValueOnce(textResponse("response_format json_object unsupported", 400))
      .mockResolvedValueOnce(jsonResponse({ choices: [{ message: { content: "raw text" } }] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await makeProvider().generate(params);
    expect(result.text).toBe("raw text");
    const thirdBody = JSON.parse(fetchMock.mock.calls[2][1].body as string);
    expect(thirdBody.response_format).toBeUndefined();
  });

  it("maps 401 and 403 to auth errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("bad key", 401)));
    await expectProviderError(makeProvider().generate(params), "auth");
  });

  it("maps 429 to a rate limit error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("slow down", 429)));
    await expectProviderError(makeProvider().generate(params), "rate_limited");
  });

  it("maps 500 to an upstream error and 404 to upstream", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("boom", 500)));
    await expectProviderError(makeProvider().generate(params), "upstream");
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("missing", 404)));
    await expectProviderError(makeProvider().generate(params), "upstream");
  });

  it("maps an aborted fetch to a timeout error", async () => {
    const aborted = Object.assign(new Error("aborted"), { name: "AbortError" });
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(aborted));
    await expectProviderError(makeProvider().generate(params), "timeout");
  });

  it("maps a network failure to a network error", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expectProviderError(makeProvider().generate(params), "network");
  });

  it("rejects empty content, content filters, refusals, and non-JSON bodies", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: "   " } }] })));
    await expectProviderError(makeProvider().generate(params), "invalid_response");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: "x" }, finish_reason: "content_filter" }] })),
    );
    await expectProviderError(makeProvider().generate(params), "blocked");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: "", refusal: "I cannot help" } }] })),
    );
    await expectProviderError(makeProvider().generate(params), "blocked");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("<html>oops</html>", 200)));
    await expectProviderError(makeProvider().generate(params), "invalid_response");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ choices: [] })));
    await expectProviderError(makeProvider().generate(params), "invalid_response");
  });

  it("joins array content parts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ choices: [{ message: { content: [{ text: "part one " }, { text: "part two" }] } }] })),
    );
    const result = await makeProvider().generate(params);
    expect(result.text).toBe("part one part two");
  });
});

describe("createGeminiProvider", () => {
  const makeProvider = () => createGeminiProvider({ apiKey: "gem-key", model: "gemini-test" });

  it("sends system instruction, user content, and a JSON schema", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({ candidates: [{ content: { parts: [{ text: '{"titles":[]}' }] }, finishReason: "STOP" }] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await makeProvider().generate(params);
    expect(result.text).toBe('{"titles":[]}');

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://generativelanguage.googleapis.com/v1beta/models/gemini-test:generateContent");
    expect((init.headers as Record<string, string>)["x-goog-api-key"]).toBe("gem-key");
    const sent = JSON.parse(init.body as string);
    expect(sent.systemInstruction.parts[0].text).toBe("system text");
    expect(sent.contents[0].parts[0].text).toBe("user text");
    expect(sent.generationConfig.responseMimeType).toBe("application/json");
    expect(sent.generationConfig.responseJsonSchema.required).toEqual(["titles", "description", "hashtags"]);
  });

  it("retries without the schema when Gemini rejects it", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(textResponse("Invalid JSON payload: Unknown name responseJsonSchema", 400))
      .mockResolvedValueOnce(jsonResponse({ candidates: [{ content: { parts: [{ text: '{"ok":true}' }] } }] }));
    vi.stubGlobal("fetch", fetchMock);

    const result = await makeProvider().generate(params);
    expect(result.text).toBe('{"ok":true}');
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const secondBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(secondBody.generationConfig.responseJsonSchema).toBeUndefined();
    expect(secondBody.generationConfig.responseMimeType).toBe("application/json");
  });

  it("ignores thought parts and joins text parts", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        jsonResponse({
          candidates: [{ content: { parts: [{ text: "thinking...", thought: true }, { text: "A" }, { text: "B" }] } }],
        }),
      ),
    );
    const result = await makeProvider().generate(params);
    expect(result.text).toBe("AB");
  });

  it("treats prompt and candidate blocks as blocked errors", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({ promptFeedback: { blockReason: "SAFETY" } })));
    await expectProviderError(makeProvider().generate(params), "blocked");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ candidates: [{ finishReason: "SAFETY", content: { parts: [] } }] })),
    );
    await expectProviderError(makeProvider().generate(params), "blocked");
  });

  it("rejects missing candidates and empty text", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(jsonResponse({})));
    await expectProviderError(makeProvider().generate(params), "invalid_response");

    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ candidates: [{ finishReason: "STOP", content: { parts: [] } }] })),
    );
    await expectProviderError(makeProvider().generate(params), "invalid_response");
  });

  it("maps HTTP and transport failures", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("denied", 403)));
    await expectProviderError(makeProvider().generate(params), "auth");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("quota", 429)));
    await expectProviderError(makeProvider().generate(params), "rate_limited");

    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(textResponse("oops", 503)));
    await expectProviderError(makeProvider().generate(params), "upstream");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(Object.assign(new Error("t"), { name: "TimeoutError" })));
    await expectProviderError(makeProvider().generate(params), "timeout");

    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("fetch failed")));
    await expectProviderError(makeProvider().generate(params), "network");
  });
});

describe("provider selection", () => {
  it("prefers an explicit AI_PROVIDER", () => {
    expect(selectProviderId({ AI_PROVIDER: "gemini", NVIDIA_API_KEY: "a", GEMINI_API_KEY: "b" })).toBe("gemini");
    expect(selectProviderId({ AI_PROVIDER: "Groq", GROQ_API_KEY: "c" })).toBe("groq");
  });

  it("auto-detects in the order gemini, groq, nvidia", () => {
    const all = { NVIDIA_API_KEY: "a", GEMINI_API_KEY: "b", GROQ_API_KEY: "g" };
    expect(selectProviderId(all)).toBe("gemini");
    expect(selectProviderId({ ...all, GEMINI_API_KEY: "" })).toBe("groq");
    expect(selectProviderId({ NVIDIA_API_KEY: "a" })).toBe("nvidia");
    expect(selectProviderId({})).toBeNull();
  });

  it("builds the Groq provider against its OpenAI-compatible endpoint", async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      jsonResponse({ choices: [{ message: { content: '{"titles":[]}' } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const groq = createProviderFromEnv({ GROQ_API_KEY: "gsk-test" });
    expect(groq.id).toBe("groq");
    expect(groq.model).toBe("openai/gpt-oss-120b");

    await groq.generate(params);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe("https://api.groq.com/openai/v1/chat/completions");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer gsk-test");
    const sent = JSON.parse(init.body as string);
    expect(sent.model).toBe("openai/gpt-oss-120b");
    expect(sent.response_format.type).toBe("json_schema");
    expect(sent.response_format.json_schema.strict).toBe(true);
    expect(sent.reasoning_effort).toBe("low");

    const twentyB = createProviderFromEnv({ GROQ_API_KEY: "k", GROQ_MODEL: "openai/gpt-oss-20b" });
    expect(twentyB.model).toBe("openai/gpt-oss-20b");
    await twentyB.generate(params);
    expect(JSON.parse(fetchMock.mock.calls[1][1].body as string).reasoning_effort).toBe("low");

    const custom = createProviderFromEnv({ GROQ_API_KEY: "k", GROQ_MODEL: "custom/model" });
    await custom.generate(params);
    expect(JSON.parse(fetchMock.mock.calls[2][1].body as string).reasoning_effort).toBeUndefined();
  });

  it("throws a config error for an unknown provider name", () => {
    expect(() => selectProviderId({ AI_PROVIDER: "mystery", NVIDIA_API_KEY: "a" })).toThrow(ProviderError);
  });

  it("builds each provider with the default or overridden model", () => {
    const nvidia = createProviderFromEnv({ NVIDIA_API_KEY: "k" });
    expect(nvidia.id).toBe("nvidia");
    expect(nvidia.model).toBe("qwen/qwen4-35b-a3b");

    const gemini = createProviderFromEnv({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "k", GEMINI_MODEL: "custom-gemini" });
    expect(gemini.id).toBe("gemini");
    expect(gemini.model).toBe("custom-gemini");

    const geminiDefault = createProviderFromEnv({ GEMINI_API_KEY: "k" });
    expect(geminiDefault.model).toBe("gemini-3.1-flash-lite");
  });

  it("asks the default NVIDIA model for low reasoning effort, but leaves overrides untouched", async () => {
    const fetchMock = vi.fn().mockImplementation(async () =>
      jsonResponse({ choices: [{ message: { content: '{"titles":[]}' } }] }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await createProviderFromEnv({ NVIDIA_API_KEY: "k" }).generate(params);
    const defaultBody = JSON.parse(fetchMock.mock.calls[0][1].body as string);
    expect(defaultBody.reasoning_effort).toBe("low");

    await createProviderFromEnv({ NVIDIA_API_KEY: "k", NVIDIA_MODEL: "other/model" }).generate(params);
    const overrideBody = JSON.parse(fetchMock.mock.calls[1][1].body as string);
    expect(overrideBody.reasoning_effort).toBeUndefined();
    expect(overrideBody.model).toBe("other/model");
  });

  it("throws a config error when the key for the chosen provider is missing", () => {
    expect(() => createProviderFromEnv({ AI_PROVIDER: "gemini", GEMINI_API_KEY: "" })).toThrow(ProviderError);
    expect(() => createProviderFromEnv({ AI_PROVIDER: "groq", GROQ_API_KEY: "" })).toThrow(ProviderError);
    expect(() => createProviderFromEnv({})).toThrow(ProviderError);
  });

  it("builds a fallback chain: explicit primary first, then other configured providers", () => {
    const explicit = createProviderChainFromEnv({ AI_PROVIDER: "nvidia", NVIDIA_API_KEY: "n", GEMINI_API_KEY: "g" });
    expect(explicit.map((provider) => provider.id)).toEqual(["nvidia", "gemini"]);

    const auto = createProviderChainFromEnv({ NVIDIA_API_KEY: "n", GEMINI_API_KEY: "g" });
    expect(auto.map((provider) => provider.id)).toEqual(["gemini", "nvidia"]);

    const withGroq = createProviderChainFromEnv({
      NVIDIA_API_KEY: "n",
      GEMINI_API_KEY: "g",
      GROQ_API_KEY: "q",
    });
    expect(withGroq.map((provider) => provider.id)).toEqual(["gemini", "groq", "nvidia"]);

    const single = createProviderChainFromEnv({ NVIDIA_API_KEY: "n" });
    expect(single.map((provider) => provider.id)).toEqual(["nvidia"]);

    expect(() => createProviderChainFromEnv({})).toThrow(ProviderError);
    expect(() => createProviderChainFromEnv({ AI_PROVIDER: "nvidia", GEMINI_API_KEY: "g" })).toThrow(ProviderError);
  });
});
