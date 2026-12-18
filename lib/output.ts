import { OUTPUT_LIMITS } from "./constants";
import type { IdeaResult } from "./types";

export type OutputParseResult =
  | { ok: true; result: IdeaResult }
  | { ok: false; problems: string[] };

const ZERO_WIDTH = /[\u200B-\u200D\u2060\uFEFF]/g;
const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

function tidyInline(value: string): string {
  return value
    .replace(ZERO_WIDTH, "")
    .replace(CONTROL_CHARS, "")
    .replace(/\s*[\u2013\u2014]\s*/g, ", ")
    .replace(/\s+/g, " ")
    .replace(/,\s*,/g, ", ")
    .replace(/^[,\s]+|[,\s]+$/g, "")
    .trim();
}

function tidyBlock(value: string): string {
  return value
    .replace(ZERO_WIDTH, "")
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(/\s*[\u2013\u2014]\s*/g, ", ")
    .replace(/[ \t]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/,\s*,/g, ", ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function stripWrappingQuotes(value: string): string {
  const pairs: Array<[string, string]> = [
    ['"', '"'],
    ["'", "'"],
    ["\u201C", "\u201D"],
    ["\u2018", "\u2019"],
  ];
  for (const [open, close] of pairs) {
    if (value.length > 1 && value.startsWith(open) && value.endsWith(close)) {
      return value.slice(1, -1).trim();
    }
  }
  return value;
}

function compactKey(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "");
}

function normalizeHashtag(value: string): string | null {
  const cleaned = value
    .replace(ZERO_WIDTH, "")
    .replace(/^#+/, "")
    .replace(/[\u2013\u2014]/g, " ")
    .replace(/\s+/g, "")
    .replace(/[^\p{L}\p{N}_]/gu, "")
    .slice(0, OUTPUT_LIMITS.hashtagMax - 1);
  if (!cleaned) return null;
  return `#${cleaned}`;
}

export function findJsonObject(text: string): unknown | null {
  let cleaned = text.replace(ZERO_WIDTH, "").trim();

  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenceMatch) cleaned = fenceMatch[1].trim();

  const tryParse = (candidate: string): unknown | null => {
    try {
      return JSON.parse(candidate);
    } catch {
      return null;
    }
  };

  const direct = tryParse(cleaned);
  if (direct && typeof direct === "object") return direct;

  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) return null;

  const sliced = cleaned.slice(start, end + 1);
  const parsed = tryParse(sliced);
  if (parsed && typeof parsed === "object") return parsed;

  return null;
}

export function normalizeOutput(raw: unknown): OutputParseResult {
  const problems: string[] = [];

  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return { ok: false, problems: ["The reply was not a JSON object."] };
  }

  const data = raw as Record<string, unknown>;

  const rawTitles = Array.isArray(data.titles) ? data.titles : [];
  const titles: string[] = [];
  const seenTitles = new Set<string>();
  for (const item of rawTitles) {
    if (typeof item !== "string") continue;
    const title = stripWrappingQuotes(tidyInline(item));
    if (!title) continue;
    const key = compactKey(title);
    if (seenTitles.has(key)) continue;
    seenTitles.add(key);
    titles.push(title);
  }

  if (titles.length !== OUTPUT_LIMITS.titleCount) {
    problems.push(
      `titles must contain ${OUTPUT_LIMITS.titleCount} distinct non-empty titles (found ${titles.length}).`,
    );
  }
  for (const title of titles) {
    if (title.length < OUTPUT_LIMITS.titleMin) {
      problems.push(`Title "${title}" is too short.`);
    }
    if (title.length > OUTPUT_LIMITS.titleMax) {
      problems.push(
        `Title "${title.slice(0, 40)}..." is ${title.length} characters; keep each title to ${OUTPUT_LIMITS.titleMax} characters or fewer.`,
      );
    }
  }

  const description =
    typeof data.description === "string" ? stripWrappingQuotes(tidyBlock(data.description)) : "";
  if (!description) {
    problems.push("description must be a non-empty string.");
  } else {
    if (description.length < OUTPUT_LIMITS.descriptionMin) {
      problems.push(
        `description is too short (${description.length} characters); write 90 to 160 words.`,
      );
    }
    if (description.length > OUTPUT_LIMITS.descriptionMax) {
      problems.push(
        `description is too long (${description.length} characters); keep it under ${OUTPUT_LIMITS.descriptionMax} characters.`,
      );
    }
    if (/https?:\/\/|www\./i.test(description)) {
      problems.push("description must not contain URLs; remove the link and describe the release instead.");
    }
    if (/\[[^\]]*\]|\{[^}]*\}/.test(description)) {
      problems.push("description must not contain bracketed placeholders; write finished sentences.");
    }
  }

  const rawHashtags = Array.isArray(data.hashtags) ? data.hashtags : [];
  const hashtags: string[] = [];
  const seenTags = new Set<string>();
  for (const item of rawHashtags) {
    if (typeof item !== "string") continue;
    const tag = normalizeHashtag(item);
    if (!tag) continue;
    const key = tag.toLowerCase();
    if (seenTags.has(key)) continue;
    seenTags.add(key);
    hashtags.push(tag);
  }

  if (hashtags.length < OUTPUT_LIMITS.hashtagsMin) {
    problems.push(
      `hashtags must contain at least ${OUTPUT_LIMITS.hashtagsMin} usable tags (found ${hashtags.length}).`,
    );
  }
  if (hashtags.length > OUTPUT_LIMITS.hashtagsMax) {
    hashtags.length = OUTPUT_LIMITS.hashtagsMax;
  }

  if (problems.length > 0) {
    return { ok: false, problems };
  }

  return { ok: true, result: { titles, description, hashtags } };
}

export function parseModelOutput(text: string): OutputParseResult {
  if (!text || !text.trim()) {
    return { ok: false, problems: ["The reply was empty."] };
  }
  const parsed = findJsonObject(text);
  if (parsed === null) {
    return { ok: false, problems: ["The reply was not valid JSON."] };
  }
  return normalizeOutput(parsed);
}
