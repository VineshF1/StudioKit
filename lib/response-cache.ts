import type { GenerateRequest, IdeaResult } from "./types";

const TTL_MS = 10 * 60_000;
const MAX_ENTRIES = 50;

interface CacheEntry {
  result: IdeaResult;
  expiresAt: number;
}

const cache = new Map<string, CacheEntry>();

/**
 * Identical fresh briefs reuse a recent draft so retries and repeated clicks do not
 * spend provider quota. Regenerations always bypass the cache.
 */
export function cacheKeyFor(request: GenerateRequest): string | null {
  if (request.previousTitles && request.previousTitles.length > 0) return null;
  return JSON.stringify([
    request.contentType,
    request.topic.toLowerCase(),
    request.context.toLowerCase(),
    request.tone,
  ]);
}

export function getCachedDraft(key: string): IdeaResult | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.result;
}

export function setCachedDraft(key: string, result: IdeaResult): void {
  if (cache.size >= MAX_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest !== undefined) cache.delete(oldest);
  }
  cache.set(key, { result, expiresAt: Date.now() + TTL_MS });
}

/** Exposed for tests. */
export function clearDraftCache(): void {
  cache.clear();
}
