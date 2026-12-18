import { CONTENT_TYPES, HISTORY_LIMIT, HISTORY_STORAGE_KEY, TONES, type ContentType, type Tone } from "../constants";
import type { BriefInput, IdeaResult } from "../types";

export interface HistoryEntry {
  id: string;
  createdAt: number;
  brief: BriefInput;
  result: IdeaResult;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function parseBrief(value: unknown): BriefInput | null {
  if (!isRecord(value)) return null;
  const { contentType, topic, context, tone } = value;
  if (typeof contentType !== "string" || !(CONTENT_TYPES as readonly string[]).includes(contentType)) return null;
  if (typeof tone !== "string" || !(TONES as readonly string[]).includes(tone)) return null;
  if (typeof topic !== "string" || !topic.trim()) return null;
  if (typeof context !== "string") return null;
  return {
    contentType: contentType as ContentType,
    tone: tone as Tone,
    topic: topic.slice(0, 200),
    context: context.slice(0, 600),
  };
}

function parseResult(value: unknown): IdeaResult | null {
  if (!isRecord(value)) return null;
  const { titles, description, hashtags } = value;
  if (!isStringArray(titles) || titles.length === 0) return null;
  if (typeof description !== "string" || !description.trim()) return null;
  if (!isStringArray(hashtags)) return null;
  return { titles, description, hashtags };
}

/** Validates stored JSON and drops anything malformed instead of crashing the page. */
export function parseHistory(raw: string | null): HistoryEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];

  const entries: HistoryEntry[] = [];
  for (const item of parsed) {
    if (!isRecord(item)) continue;
    if (typeof item.id !== "string" || !item.id) continue;
    if (typeof item.createdAt !== "number" || !Number.isFinite(item.createdAt)) continue;
    const brief = parseBrief(item.brief);
    const result = parseResult(item.result);
    if (!brief || !result) continue;
    entries.push({ id: item.id, createdAt: item.createdAt, brief, result });
  }

  return entries.sort((a, b) => b.createdAt - a.createdAt).slice(0, HISTORY_LIMIT);
}

function getStorage(): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadHistory(): HistoryEntry[] {
  const storage = getStorage();
  if (!storage) return [];
  try {
    return parseHistory(storage.getItem(HISTORY_STORAGE_KEY));
  } catch {
    return [];
  }
}

/** Returns false when the browser refuses storage (private mode, quota, disabled). */
export function saveHistory(entries: HistoryEntry[]): boolean {
  const storage = getStorage();
  if (!storage) return false;
  try {
    storage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, HISTORY_LIMIT)));
    return true;
  } catch {
    return false;
  }
}

export function createHistoryEntry(brief: BriefInput, result: IdeaResult): HistoryEntry {
  const random = Math.random().toString(36).slice(2, 10);
  const id =
    typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${random}`;
  return { id, createdAt: Date.now(), brief, result };
}
