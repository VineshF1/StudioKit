import { describe, expect, it } from "vitest";
import { findJsonObject, normalizeOutput, parseModelOutput } from "@/lib/output";

const longDescription = [
  "Midnight on the Last Train Home is a warm indie pop single about the quiet hour between leaving and arriving, written for anyone who has ever watched a city slide past a window.",
  "",
  "Soft guitars and a slow drum machine carry the song, with a chorus built for late night playlists and long walks home. Play it loud on headphones and let the last train do the rest.",
].join("\n");

const validRaw = {
  titles: [
    "Midnight on the Last Train Home (Official Audio)",
    "Why the Last Train Home Feels Different at Midnight",
    "A Slow Song for the Ride Home After Midnight",
  ],
  description: longDescription,
  hashtags: ["#IndiePop", "#NewMusic", "#LateNight", "#BedroomPop", "#Midnight", "#SongOfTheNight"],
};

describe("findJsonObject", () => {
  it("parses plain JSON, fenced JSON, and JSON wrapped in prose", () => {
    expect(findJsonObject('{"a":1}')).toEqual({ a: 1 });
    expect(findJsonObject('```json\n{"a":1}\n```')).toEqual({ a: 1 });
    expect(findJsonObject('Here you go:\n{"a":1}\nHope that helps')).toEqual({ a: 1 });
  });

  it("returns null for unrecoverable text", () => {
    expect(findJsonObject("not json at all")).toBeNull();
    expect(findJsonObject("{broken")).toBeNull();
  });
});

describe("normalizeOutput", () => {
  it("accepts a valid payload unchanged", () => {
    const parsed = normalizeOutput(validRaw);
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.result.titles).toEqual(validRaw.titles);
      expect(parsed.result.hashtags).toEqual(validRaw.hashtags);
      expect(parsed.result.description).toBe(longDescription);
    }
  });

  it("rejects fewer than three titles", () => {
    const parsed = normalizeOutput({ ...validRaw, titles: validRaw.titles.slice(0, 2) });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.problems.join(" ")).toMatch(/3 distinct/i);
  });

  it("drops duplicate titles and reports the shortfall", () => {
    const parsed = normalizeOutput({ ...validRaw, titles: [validRaw.titles[0], validRaw.titles[0], validRaw.titles[1]] });
    expect(parsed.ok).toBe(false);
  });

  it("rejects an overlong title", () => {
    const parsed = normalizeOutput({
      ...validRaw,
      titles: [validRaw.titles[0], validRaw.titles[1], "x".repeat(101)],
    });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.problems.join(" ")).toMatch(/100 characters/i);
  });

  it("strips wrapping quotes on titles", () => {
    const parsed = normalizeOutput({
      ...validRaw,
      titles: ['"Midnight on the Last Train Home"', "'Why the Last Train Matters'", '"A Slow Song for the Ride Home"'],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.result.titles[0]).toBe("Midnight on the Last Train Home");
  });

  it("replaces em and en dashes with commas and tidies spacing", () => {
    const parsed = normalizeOutput({
      ...validRaw,
      titles: [
        "Midnight on the Last Train Home \u2014 Official Audio",
        "Why the Last Train Home Feels Different \u2013 At Midnight",
        "A Slow Song for the Ride Home After Midnight",
      ],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.result.titles[0]).toBe("Midnight on the Last Train Home, Official Audio");
      expect(parsed.result.titles[1]).toBe("Why the Last Train Home Feels Different, At Midnight");
      expect(parsed.result.titles.join(" ")).not.toMatch(/[\u2013\u2014]/);
    }
  });

  it("rejects a description with URLs or placeholders", () => {
    const withUrl = normalizeOutput({ ...validRaw, description: `${longDescription} https://example.com/listen` });
    expect(withUrl.ok).toBe(false);
    const withPlaceholder = normalizeOutput({ ...validRaw, description: `${longDescription} [Link in bio]` });
    expect(withPlaceholder.ok).toBe(false);
  });

  it("rejects a too short description", () => {
    const parsed = normalizeOutput({ ...validRaw, description: "Too short to publish." });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.problems.join(" ")).toMatch(/too short/i);
  });

  it("normalizes hashtags: adds missing hash, strips punctuation, dedupes, caps at 8", () => {
    const parsed = normalizeOutput({
      ...validRaw,
      hashtags: [
        "indiepop",
        "#NewMusic!",
        "#newmusic",
        "#Late Night",
        "#Bedroom-Pop",
        "#Midnight",
        "#SongOfTheNight",
        "#ExtraOne",
        "#ExtraTwo",
        "#ExtraThree",
      ],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.result.hashtags).toEqual([
        "#indiepop",
        "#NewMusic",
        "#LateNight",
        "#BedroomPop",
        "#Midnight",
        "#SongOfTheNight",
        "#ExtraOne",
        "#ExtraTwo",
      ]);
    }
  });

  it("rejects fewer than five usable hashtags", () => {
    const parsed = normalizeOutput({ ...validRaw, hashtags: ["#One", "#Two", "#", "###"] });
    expect(parsed.ok).toBe(false);
    if (!parsed.ok) expect(parsed.problems.join(" ")).toMatch(/at least 5/i);
  });

  it("truncates an overlong hashtag to 30 characters including the hash", () => {
    const parsed = normalizeOutput({
      ...validRaw,
      hashtags: [`#${"a".repeat(45)}`, "#Two", "#Three", "#Four", "#Five", "#Six"],
    });
    expect(parsed.ok).toBe(true);
    if (parsed.ok) expect(parsed.result.hashtags[0].length).toBe(30);
  });
});

describe("parseModelOutput", () => {
  it("parses a fenced valid reply", () => {
    const parsed = parseModelOutput("```json\n" + JSON.stringify(validRaw) + "\n```");
    expect(parsed.ok).toBe(true);
  });

  it("reports empty and non-JSON replies", () => {
    expect(parseModelOutput("").ok).toBe(false);
    expect(parseModelOutput("I cannot do that.").ok).toBe(false);
  });

  it("reports a non-object JSON payload", () => {
    const parsed = parseModelOutput("[1,2,3]");
    expect(parsed.ok).toBe(false);
  });
});
