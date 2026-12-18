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
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim() || "anonymous";
  const realIp = request.headers.get("x-real-ip");
  if (realIp) return realIp.trim();
  return "anonymous";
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

  let rawText: string;
  try {
    rawText = await request.text();
  } catch {
    return errorResponse(400, "invalid_json", "The request body could not be read.");
  }
  if (rawText.length > MAX_BODY_BYTES) {
    return errorResponse(413, "payload_too_large", "The brief is too large. Shorten it and try again.");
  }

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
