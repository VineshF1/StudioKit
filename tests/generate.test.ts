import { beforeEach, describe, expect, it, vi } from "vitest";
import { ProviderError } from "@/lib/errors";
import { generateDraft, resetProviderCooldowns } from "@/lib/generate";
import type { AIProvider, GenerateParams } from "@/lib/providers/types";
import type { PromptBrief } from "@/lib/prompt";

const brief: PromptBrief = {
  contentType: "song",
  topic: "Midnight on the Last Train Home",
  context: "Indie pop single",
  tone: "emotional",
};

const description =
  "Midnight on the Last Train Home is a warm indie pop single about the quiet hour between leaving and arriving, written for anyone who has watched a city slide past a window.\n\nSoft guitars and a slow drum machine carry the song, with a chorus built for late night playlists and long walks home. Play it loud on headphones and let the last train do the rest.";

const goodText = JSON.stringify({
  titles: ["Midnight on the Last Train Home", "A Slow Song for the Ride After Midnight", "Late Trains and Long Goodbyes"],
  description,
  hashtags: ["#IndiePop", "#NewMusic", "#LateNight", "#BedroomPop", "#Midnight", "#SongOfTheNight"],
});

function makeProvider(responses: Array<() => Promise<{ text: string }>>) {
  const seen: GenerateParams[] = [];
  let call = 0;
  const provider: AIProvider = {
    id: "nvidia",
    model: "test/model",
    generate: vi.fn(async (params: GenerateParams) => {
      seen.push(params);
      const next = responses[Math.min(call, responses.length - 1)];
      call += 1;
      return next();
    }),
  };
  return { provider, seen };
}

describe("generateDraft", () => {
  beforeEach(() => {
    resetProviderCooldowns();
  });

  it("returns the parsed draft when the first reply is valid", async () => {
    const { provider, seen } = makeProvider([async () => ({ text: goodText })]);
    const result = await generateDraft({ brief, provider });
    expect(result.titles).toHaveLength(3);
    expect(result.hashtags).toHaveLength(6);
    expect(seen).toHaveLength(1);
    expect(seen[0].system).toContain("Emotional");
    expect(seen[0].user).toContain("Midnight on the Last Train Home");
    expect(seen[0].user).toContain("Song");
  });

  it("includes previous titles in a regeneration prompt", async () => {
    const { provider, seen } = makeProvider([async () => ({ text: goodText })]);
    await generateDraft({
      brief: { ...brief, previousTitles: ["Old Title One", "Old Title Two"] },
      provider,
    });
    expect(seen[0].user).toContain("Old Title One");
    expect(seen[0].user).toContain("regeneration");
  });

  it("repairs a malformed first reply with one follow-up call", async () => {
    const { provider, seen } = makeProvider([
      async () => ({ text: "Sure! Here are your titles: Midnight Train" }),
      async () => ({ text: goodText }),
    ]);
    const logs: string[] = [];
    const result = await generateDraft({ brief, provider, log: (message) => logs.push(message) });

    expect(result.titles).toHaveLength(3);
    expect(seen).toHaveLength(2);
    expect(seen[1].user).toContain("Problems found");
    expect(seen[1].user).toContain("not valid JSON");
    expect(logs[0]).toMatch(/repair/i);
  });

  it("fails with invalid_response when the repair reply is still invalid", async () => {
    const { provider } = makeProvider([
      async () => ({ text: "no json" }),
      async () => ({ text: JSON.stringify({ titles: ["only one"], description: "short", hashtags: [] }) }),
    ]);
    await expect(generateDraft({ brief, provider })).rejects.toMatchObject({ kind: "invalid_response" });
  });

  it("propagates the only provider's error without retrying", async () => {
    const generate = vi.fn(async () => {
      throw new ProviderError("rate_limited", "slow down", 429);
    });
    const provider: AIProvider = { id: "nvidia", model: "test/model", generate };
    await expect(generateDraft({ brief, provider })).rejects.toMatchObject({ kind: "rate_limited" });
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("falls back to the next provider when the first fails for a transient reason", async () => {
    const primary: AIProvider = {
      id: "nvidia",
      model: "test/primary",
      generate: vi.fn(async () => {
        throw new ProviderError("upstream", "overloaded", 503);
      }),
    };
    const secondary = makeProvider([async () => ({ text: goodText })]).provider;
    const logs: string[] = [];
    const result = await generateDraft({
      brief,
      providers: [primary, secondary],
      log: (message) => logs.push(message),
    });
    expect(result.titles).toHaveLength(3);
    expect(primary.generate).toHaveBeenCalledTimes(1);
    expect(secondary.generate).toHaveBeenCalledTimes(1);
    expect(logs.some((line) => /fallback provider succeeded/i.test(line))).toBe(true);
  });

  it("does not fall back on an auth error", async () => {
    const primary: AIProvider = {
      id: "nvidia",
      model: "test/primary",
      generate: vi.fn(async () => {
        throw new ProviderError("auth", "bad key", 401);
      }),
    };
    const secondary = makeProvider([async () => ({ text: goodText })]).provider;
    await expect(generateDraft({ brief, providers: [primary, secondary] })).rejects.toMatchObject({ kind: "auth" });
    expect(secondary.generate).not.toHaveBeenCalled();
  });

  it("throws the first failure when every provider fails", async () => {
    const first: AIProvider = {
      id: "nvidia",
      model: "test/first",
      generate: vi.fn(async () => {
        throw new ProviderError("timeout", "timed out");
      }),
    };
    const second = makeProvider([
      async () => {
        throw new ProviderError("rate_limited", "slow down", 429);
      },
    ]).provider;
    await expect(generateDraft({ brief, providers: [first, second] })).rejects.toMatchObject({ kind: "timeout" });
  });

  it("tries a rate-limited provider last on the next request", async () => {
    const gemini = {
      ...makeProvider([
        async () => {
          throw new ProviderError("rate_limited", "quota", 429);
        },
      ]).provider,
      id: "gemini" as const,
    };
    const groq = { ...makeProvider([async () => ({ text: goodText })]).provider, id: "groq" as const };

    await generateDraft({ brief, providers: [gemini, groq] });
    expect(gemini.generate).toHaveBeenCalledTimes(1);
    expect(groq.generate).toHaveBeenCalledTimes(1);

    await generateDraft({ brief, providers: [gemini, groq] });
    expect(gemini.generate).toHaveBeenCalledTimes(1);
    expect(groq.generate).toHaveBeenCalledTimes(2);
  });

  it("aborts a hanging provider after the timeout", async () => {
    const provider: AIProvider = {
      id: "nvidia",
      model: "test/model",
      generate: (params) =>
        new Promise((_, reject) => {
          params.signal.addEventListener("abort", () => reject(new ProviderError("timeout", "aborted")));
        }),
    };
    const started = Date.now();
    await expect(generateDraft({ brief, provider, timeoutMs: 40 })).rejects.toMatchObject({ kind: "timeout" });
    expect(Date.now() - started).toBeLessThan(2000);
  });
});
