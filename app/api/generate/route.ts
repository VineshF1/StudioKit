import { NextResponse, type NextRequest } from "next/server";
import { toPublicError } from "@/lib/errors";
import { generateDraft } from "@/lib/generate";
import { checkRateLimit } from "@/lib/rate-limit";
import { cacheKeyFor, getCachedDraft, setCachedDraft } from "@/lib/response-cache";
import { parseGenerateRequest } from "@/lib/validation";
import type { ApiErrorBody } from "@/lib/types";

// Provider fallbacks can take a while; keep the function alive long enough on Vercel.
export const maxDuration = 60;

const MAX_BODY_BYTES = 16 * 1024;

function errorResponse(status: number, code: string, message: string, extra?: { fields?: Record<string, string>; headers?: Record<string, string> }) {
  const body: ApiErrorBody = { error: { code, message, ...(extra?.fields ? { fields: extra.fields } : {}) } };
  return NextResponse.json(body, {
    status,
    headers: { "Cache-Control": "no-store", ...(extra?.headers ?? {}) },
  });
}

function getClientKey(request: NextRequest): string {
  // Prefer Vercel's platform-set client IP. The leftmost x-forwarded-for entry is
  // client-supplied and spoofable, so fall back to the last (platform-appended) hop.
  const vercelForwarded = request.headers.get("x-vercel-forwarded-for");
  if (vercelForwarded) return vercelForwarded.split(",")[0].trim() || "anonymous";
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const hops = forwarded.split(",").map((hop) => hop.trim()).filter(Boolean);
    return hops[hops.length - 1] ?? "anonymous";
  }
  return "anonymous";
}

type BodyReadResult = { ok: true; text: string } | { ok: false; tooLarge: true };

/** Reads the request body while counting UTF-8 bytes, stopping past the cap. */
async function readBodyWithByteLimit(request: NextRequest): Promise<BodyReadResult> {
  if (!request.body) {
    // Fallback for request doubles without a readable stream.
    const text = await request.text();
    return new TextEncoder().encode(text).length > MAX_BODY_BYTES
      ? { ok: false, tooLarge: true }
      : { ok: true, text };
  }

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let totalBytes = 0;
  let text = "";
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    totalBytes += value.byteLength;
    if (totalBytes > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => undefined);
      return { ok: false, tooLarge: true };
    }
    text += decoder.decode(value, { stream: true });
  }
  text += decoder.decode();
  return { ok: true, text };
}

export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    return errorResponse(415, "unsupported_media_type", "Send the brief as application/json.");
  }

  const declaredLength = Number(request.headers.get("content-length") ?? "0");
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return errorResponse(413, "payload_too_large", "The brief is too large. Shorten it and try again.");
  }

  let body: BodyReadResult;
  try {
    body = await readBodyWithByteLimit(request);
  } catch {
    return errorResponse(400, "invalid_json", "The request body could not be read.");
  }
  if (!body.ok) {
    return errorResponse(413, "payload_too_large", "The brief is too large. Shorten it and try again.");
  }
  const rawText = body.text;

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawText);
  } catch {
    return errorResponse(400, "invalid_json", "The request body is not valid JSON.");
  }

  const parsed = parseGenerateRequest(rawJson);
  if (!parsed.success) {
    return errorResponse(400, "invalid_input", parsed.message, { fields: parsed.fields });
  }

  const rate = checkRateLimit(getClientKey(request));
  if (!rate.allowed) {
    return errorResponse(
      429,
      "rate_limited",
      `You have sent several drafts in a row. Try again in ${rate.retryAfterSeconds} seconds.`,
      { headers: { "Retry-After": String(rate.retryAfterSeconds) } },
    );
  }

  const cacheKey = cacheKeyFor(parsed.data);
  if (cacheKey) {
    const cached = getCachedDraft(cacheKey);
    if (cached) {
      return NextResponse.json({ result: cached }, { status: 200, headers: { "Cache-Control": "no-store" } });
    }
  }

  try {
    const result = await generateDraft({
      brief: parsed.data,
      log: (message, meta) => console.warn(`[studiokit] ${message}`, meta ?? ""),
    });
    if (cacheKey) setCachedDraft(cacheKey, result);
    return NextResponse.json({ result }, { status: 200, headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const publicError = toPublicError(error);
    const detail = error instanceof Error ? error.message : "unknown error";
    console.error(`[studiokit] generate failed (${publicError.code}): ${detail}`);
    return errorResponse(publicError.status, publicError.code, publicError.message);
  }
}
