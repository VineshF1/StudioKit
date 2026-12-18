import { beforeEach, describe, expect, it } from "vitest";
import { checkRateLimit, resetRateLimit } from "@/lib/rate-limit";

beforeEach(() => {
  resetRateLimit();
});

describe("checkRateLimit", () => {
  it("allows up to the limit and blocks the next request", () => {
    const now = 1_000_000;
    for (let i = 0; i < 6; i += 1) {
      expect(checkRateLimit("1.2.3.4", { now: now + i }).allowed).toBe(true);
    }
    const blocked = checkRateLimit("1.2.3.4", { now: now + 5000 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.remaining).toBe(0);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
    expect(blocked.retryAfterSeconds).toBeLessThanOrEqual(60);
  });

  it("tracks keys independently", () => {
    for (let i = 0; i < 6; i += 1) checkRateLimit("a", { now: 1000 });
    expect(checkRateLimit("a", { now: 1001 }).allowed).toBe(false);
    expect(checkRateLimit("b", { now: 1001 }).allowed).toBe(true);
  });

  it("allows requests again after the window passes", () => {
    for (let i = 0; i < 6; i += 1) checkRateLimit("a", { now: 1000 });
    expect(checkRateLimit("a", { now: 60_500 }).allowed).toBe(false);
    expect(checkRateLimit("a", { now: 61_001 }).allowed).toBe(true);
  });

  it("honours custom limits and windows", () => {
    expect(checkRateLimit("x", { limit: 2, windowMs: 1000, now: 0 }).allowed).toBe(true);
    expect(checkRateLimit("x", { limit: 2, windowMs: 1000, now: 10 }).allowed).toBe(true);
    const blocked = checkRateLimit("x", { limit: 2, windowMs: 1000, now: 20 });
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);
  });
});
