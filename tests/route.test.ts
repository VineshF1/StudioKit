import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";
import { POST } from "@/app/api/generate/route";
import { resetRateLimit } from "@/lib/rate-limit";
import { clearDraftCache } from "@/lib/response-cache";

const validBody = {
  contentType: "song",
  topic: "Midnight on the Last Train Home",
  context: "Indie pop single",
  tone: "emotional",
};

const goodDraft = {
  titles: [
    "Midnight on the Last Train Home (Official Audio)",
    "Why the Last Train Home Feels Different",
    "A Slow Song for the Ride Home at Midnight",
  ],
  description:
    "Midnight on the Last Train Home is a warm indie pop single about the quiet hour between leaving and arriving, written for anyone who watches a city slide past a window.\n\nSoft guitars and a slow drum machine carry the song, with a chorus built for late night playlists and long walks home. Play it loud on headphones and let the last train do the rest.",
  hashtags: ["#IndiePop", "#NewMusic", "#LateNight", "#BedroomPop", "#Midnight", "#SongOfTheNight"],
};

function makeRequest(body: unknown, headers: Record<string, string> = {}): NextRequest {
  return new NextRequest("http://localhost:3000/api/generate", {
    method: "POST",
    headers: { "Content-Type": "application/json", "x-forwarded-for": "203.0.113.7", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

function geminiReply(text: string): Response {
  return new Response(
    JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: "STOP" }] }),
    { status: 200, headers: { "Content-Type": "application/json" } },
  );
}

beforeEach(() => {
  resetRateLimit();
  clearDraftCache();
  vi.stubEnv("AI_PROVIDER", "gemini");
  vi.stubEnv("GEMINI_API_KEY", "test-key");
  vi.stubEnv("NVIDIA_API_KEY", "");
  vi.stubEnv("OPENAI_API_KEY", "");
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

describe("POST /api/generate", () => {
  it("returns a validated draft with no-store caching", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(geminiReply(JSON.stringify(goodDraft))));
    const response = await POST(makeRequest(validBody));
    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    const json = await response.json();
    expect(json.result.titles).toEqual(goodDraft.titles);
    expect(json.result.hashtags).toEqual(goodDraft.hashtags);
  });

  it("serves a repeated fresh brief from cache without calling the provider twice", async () => {
    const fetchMock = vi.fn().mockImplementation(async () => geminiReply(JSON.stringify(goodDraft)));
    vi.stubGlobal("fetch", fetchMock);
    const first = await POST(makeRequest(validBody));
    const second = await POST(makeRequest(validBody));
    expect(first.status).toBe(200);
    expect(second.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect((await second.json()).result.titles).toEqual(goodDraft.titles);

    const regen = await POST(makeRequest({ ...validBody, previousTitles: goodDraft.titles }));
    expect(regen.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("rejects non-JSON content types", async () => {
    const response = await POST(makeRequest(validBody, { "Content-Type": "text/plain" }));
    expect(response.status).toBe(415);
    const json = await response.json();
    expect(json.error.code).toBe("unsupported_media_type");
  });

  it("rejects malformed JSON", async () => {
    const response = await POST(makeRequest("{broken"));
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_json");
  });

  it("rejects invalid fields and lists them per field", async () => {
    const response = await POST(makeRequest({ contentType: "podcast", topic: "x", tone: "loud" }));
    expect(response.status).toBe(400);
    const json = await response.json();
    expect(json.error.code).toBe("invalid_input");
    expect(Object.keys(json.error.fields).sort()).toEqual(["contentType", "tone", "topic"]);
  });

  it("rejects oversized bodies", async () => {
    const response = await POST(makeRequest({ ...validBody, topic: "a".repeat(20_000) }));
    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe("payload_too_large");
  });

  it("rejects bodies over the byte limit even when the character count fits", async () => {
    // 9,000 two-byte characters stay under a 16,384 character cap but exceed it in UTF-8 bytes.
    const response = await POST(makeRequest({ ...validBody, topic: "é".repeat(9_000) }));
    expect(response.status).toBe(413);
    expect((await response.json()).error.code).toBe("payload_too_large");
  });

  it("maps a provider auth failure to 502 ai_auth_failed and logs without the key", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("API key not valid", { status: 401 })));
    const errorLog = vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await POST(makeRequest(validBody));
    expect(response.status).toBe(502);
    const json = await response.json();
    expect(json.error.code).toBe("ai_auth_failed");
    expect(json.error.message).not.toContain("test-key");
    const logged = errorLog.mock.calls.flat().join(" ");
    expect(logged).not.toContain("test-key");
  });

  it("returns 502 ai_invalid_output when the model never produces valid JSON", async () => {
    vi.stubGlobal("fetch", vi.fn().mockImplementation(async () => geminiReply("not json at all")));
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "error").mockImplementation(() => {});
    const response = await POST(makeRequest(validBody));
    expect(response.status).toBe(502);
    expect((await response.json()).error.code).toBe("ai_invalid_output");
  });

  it("returns 503 when no provider is configured", async () => {
    vi.stubEnv("AI_PROVIDER", "");
    vi.stubEnv("GEMINI_API_KEY", "");
    const response = await POST(makeRequest(validBody));
    expect(response.status).toBe(503);
    expect((await response.json()).error.code).toBe("ai_not_configured");
  });

  it("rate limits after six requests from one address and sends Retry-After", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("denied", { status: 401 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (let index = 0; index < 6; index += 1) {
      const response = await POST(makeRequest(validBody));
      expect(response.status).toBe(502);
    }
    const blocked = await POST(makeRequest(validBody));
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).toBeTruthy();
    const json = await blocked.json();
    expect(json.error.code).toBe("rate_limited");

    const otherIp = await POST(makeRequest(validBody, { "x-forwarded-for": "203.0.113.8" }));
    expect(otherIp.status).toBe(502);
  });

  it("keys the limit by the last forwarded hop, not a spoofable first entry", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue(new Response("denied", { status: 401 })));
    vi.spyOn(console, "error").mockImplementation(() => {});
    for (let index = 0; index < 6; index += 1) {
      const response = await POST(makeRequest(validBody));
      expect(response.status).toBe(502);
    }

    // A client-prepended entry must not mint a fresh bucket for the same real address.
    const spoofed = await POST(makeRequest(validBody, { "x-forwarded-for": "198.51.100.9, 203.0.113.7" }));
    expect(spoofed.status).toBe(429);
  });
});
