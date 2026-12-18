import { describe, expect, it } from "vitest";
import { parseHistory } from "@/lib/client/history";
import { formatCopyAll, formatRelative, splitParagraphs } from "@/lib/client/format";

const brief = {
  contentType: "song",
  topic: "Midnight on the Last Train Home",
  context: "Indie pop single",
  tone: "emotional",
};

const result = {
  titles: ["Title One", "Title Two", "Title Three"],
  description: "First paragraph.\n\nSecond paragraph.",
  hashtags: ["#One", "#Two", "#Three", "#Four", "#Five"],
};

function entry(id: string, createdAt: number) {
  return { id, createdAt, brief, result };
}

describe("parseHistory", () => {
  it("returns an empty list for missing, broken, or non-array data", () => {
    expect(parseHistory(null)).toEqual([]);
    expect(parseHistory("")).toEqual([]);
    expect(parseHistory("{not json")).toEqual([]);
    expect(parseHistory('{"a":1}')).toEqual([]);
  });

  it("keeps valid entries, drops malformed ones, and sorts newest first", () => {
    const raw = JSON.stringify([
      entry("old", 1000),
      { id: "bad-brief", createdAt: 5000, brief: { contentType: "podcast" }, result },
      { id: "bad-result", createdAt: 6000, brief, result: { titles: [], description: "", hashtags: [] } },
      "garbage",
      entry("new", 3000),
    ]);
    const parsed = parseHistory(raw);
    expect(parsed.map((item) => item.id)).toEqual(["new", "old"]);
  });

  it("caps the list at 20 entries", () => {
    const raw = JSON.stringify(
      Array.from({ length: 30 }, (_, index) => entry(`e${index}`, 1000 + index)),
    );
    const parsed = parseHistory(raw);
    expect(parsed).toHaveLength(20);
    expect(parsed[0].id).toBe("e29");
  });
});

describe("format helpers", () => {
  it("formats a copy-all block with titles, description, and hashtags", () => {
    const text = formatCopyAll(result);
    expect(text).toBe(
      "Title One\nTitle Two\nTitle Three\n\nFirst paragraph.\n\nSecond paragraph.\n\n#One #Two #Three #Four #Five",
    );
  });

  it("splits description paragraphs on blank lines", () => {
    expect(splitParagraphs("One.\n\nTwo.\n\n\nThree.")).toEqual(["One.", "Two.", "Three."]);
  });

  it("formats relative times", () => {
    const now = 1_700_000_000_000;
    expect(formatRelative(now - 10_000, now)).toBe("Just now");
    expect(formatRelative(now - 5 * 60_000, now)).toBe("5 min ago");
    expect(formatRelative(now - 3 * 3_600_000, now)).toBe("3 hr ago");
    expect(formatRelative(now - 30 * 3_600_000, now)).toBe("Yesterday");
    expect(formatRelative(now - 5 * 86_400_000, now)).toMatch(/^[A-Z][a-z]{2} \d{1,2}$/);
  });
});
