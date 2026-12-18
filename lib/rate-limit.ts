const WINDOW_MS = 60_000;
// Six calls per minute stay under Groq's 8,000 tokens-per-minute ceiling
// (about 1,150 tokens per draft) when requests fall back from Gemini.
const MAX_REQUESTS = 6;
const MAX_KEYS = 5_000;

const buckets = new Map<string, number[]>();

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

/**
 * Sliding-window limiter held in process memory. It protects a single server
 * process only; serverless instances each keep their own window.
 */
export function checkRateLimit(
  key: string,
  options: { limit?: number; windowMs?: number; now?: number } = {},
): RateLimitResult {
  const limit = options.limit ?? MAX_REQUESTS;
  const windowMs = options.windowMs ?? WINDOW_MS;
  const now = options.now ?? Date.now();

  const cutoff = now - windowMs;
  const existing = buckets.get(key) ?? [];
  const recent = existing.filter((stamp) => stamp > cutoff);

  if (recent.length >= limit) {
    const oldest = recent[0];
    const retryAfterSeconds = Math.max(1, Math.ceil((oldest + windowMs - now) / 1000));
    buckets.set(key, recent);
    return { allowed: false, remaining: 0, retryAfterSeconds };
  }

  recent.push(now);
  buckets.set(key, recent);

  if (buckets.size > MAX_KEYS) {
    for (const [bucketKey, stamps] of buckets) {
      if (stamps.length === 0 || stamps[stamps.length - 1] <= cutoff) {
        buckets.delete(bucketKey);
      }
      if (buckets.size <= MAX_KEYS) break;
    }
  }

  return { allowed: true, remaining: Math.max(0, limit - recent.length), retryAfterSeconds: 0 };
}

/** Exposed for tests. */
export function resetRateLimit(): void {
  buckets.clear();
}
