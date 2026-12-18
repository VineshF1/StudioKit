import { describe, expect, it } from "vitest";
import type { BriefInput } from "@/lib/types";
import { parseGenerateRequest, sanitizeMultiline, sanitizeSingleLine, validateBriefDraft } from "@/lib/validation";

const valid: BriefInput = {
  contentType: "song",
  topic: "Midnight on the Last Train Home",
  context: "Indie pop single, warm and nostalgic",
  tone: "emotional",
};

describe("sanitizers", () => {
  it("collapses single-line whitespace and strips control characters", () => {
    expect(sanitizeSingleLine("  Hello\r\n\u0000  world\t ")).toBe("Hello world");
  });

  it("keeps paragraph breaks in multiline text and caps blank lines", () => {
    expect(sanitizeMultiline("  Line one  \r\n\r\n\r\n\r\nLine two\u0007 ")).toBe("Line one\n\nLine two");
  });
});

describe("validateBriefDraft", () => {
  it("accepts a clean brief and returns it normalized", () => {
    const result = validateBriefDraft({
      contentType: "film",
      topic: "  The Lighthouse   at the Edge  ",
      context: "  Short film.\r\n\r\n\r\n\r\nMalayalam. ",
      tone: "cinematic",
    });
    expect(result.success).toBe(true);
    expect(result.errors).toEqual({});
    expect(result.brief.topic).toBe("The Lighthouse at the Edge");
    expect(result.brief.context).toBe("Short film.\n\nMalayalam.");
  });

  it("flags an empty topic", () => {
    const result = validateBriefDraft({ ...valid, topic: "   " });
    expect(result.success).toBe(false);
    expect(result.errors.topic).toMatch(/at least 2 characters/i);
  });

  it("flags a one character topic", () => {
    const result = validateBriefDraft({ ...valid, topic: "a" });
    expect(result.success).toBe(false);
    expect(result.errors.topic).toBeTruthy();
  });

  it("flags a topic with no letters or numbers", () => {
    const result = validateBriefDraft({ ...valid, topic: "!!!" });
    expect(result.success).toBe(false);
    expect(result.errors.topic).toMatch(/word or number/i);
  });

  it("flags a topic over 100 characters", () => {
    const result = validateBriefDraft({ ...valid, topic: "a".repeat(101) });
    expect(result.success).toBe(false);
    expect(result.errors.topic).toMatch(/100 characters/i);
  });

  it("flags context over 300 characters", () => {
    const result = validateBriefDraft({ ...valid, context: "x".repeat(301) });
    expect(result.success).toBe(false);
    expect(result.errors.context).toMatch(/300 characters/i);
  });

  it("allows empty context", () => {
    const result = validateBriefDraft({ ...valid, context: "" });
    expect(result.success).toBe(true);
  });

  it("flags unknown tone and content type", () => {
    const result = validateBriefDraft({
      ...valid,
      tone: "loud" as never,
      contentType: "podcast" as never,
    });
    expect(result.success).toBe(false);
    expect(result.errors.tone).toBeTruthy();
    expect(result.errors.contentType).toBeTruthy();
  });
});

describe("parseGenerateRequest", () => {
  it("accepts a valid request with previous titles", () => {
    const parsed = parseGenerateRequest({ ...valid, previousTitles: ["  Title One ", "Title Two"] });
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.previousTitles).toEqual(["Title One", "Title Two"]);
      expect(parsed.data.context).toBe(valid.context);
    }
  });

  it("treats missing context as empty", () => {
    const parsed = parseGenerateRequest({ contentType: "film", topic: "Monsoon", tone: "minimal" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.context).toBe("");
  });

  it("rejects non-objects", () => {
    for (const bad of [null, "string", 42, ["a"]]) {
      const parsed = parseGenerateRequest(bad);
      expect(parsed.success).toBe(false);
    }
  });

  it("rejects a missing topic with a field message", () => {
    const parsed = parseGenerateRequest({ contentType: "song", tone: "catchy" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.fields.topic).toBeTruthy();
  });

  it("rejects an unsupported content type", () => {
    const parsed = parseGenerateRequest({ ...valid, contentType: "series" });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.fields.contentType).toBeTruthy();
  });

  it("rejects too many previous titles", () => {
    const parsed = parseGenerateRequest({ ...valid, previousTitles: ["a", "b", "c", "d"] });
    expect(parsed.success).toBe(false);
    if (!parsed.success) expect(parsed.fields.previousTitles).toBeTruthy();
  });

  it("rejects an overlong previous title", () => {
    const parsed = parseGenerateRequest({ ...valid, previousTitles: ["x".repeat(121)] });
    expect(parsed.success).toBe(false);
  });

  it("rejects a non-array previousTitles", () => {
    const parsed = parseGenerateRequest({ ...valid, previousTitles: "Title" });
    expect(parsed.success).toBe(false);
  });

  it("strips control characters before validating", () => {
    const parsed = parseGenerateRequest({ ...valid, topic: "Neon\u0000 Nights" });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.topic).toBe("Neon Nights");
  });
});
