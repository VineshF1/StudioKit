import { z } from "zod";
import {
  CONTENT_TYPES,
  INPUT_LIMITS,
  TONES,
  type ContentType,
  type Tone,
} from "./constants";
import type { BriefInput, GenerateRequest } from "./types";

const CONTROL_CHARS = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const HAS_WORD_CHAR = /[\p{L}\p{N}]/u;

export function sanitizeSingleLine(value: string): string {
  return value
    .replace(/\r\n?/g, " ")
    .replace(CONTROL_CHARS, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function sanitizeMultiline(value: string): string {
  return value
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

const topicSchema = z
  .string()
  .trim()
  .min(INPUT_LIMITS.topicMin, { message: "Use at least 2 characters for the topic." })
  .max(INPUT_LIMITS.topicMax, {
    message: `Keep the topic to ${INPUT_LIMITS.topicMax} characters or fewer.`,
  })
  .refine((value) => HAS_WORD_CHAR.test(value), {
    message: "Add a word or number to the topic.",
  });

const contextSchema = z
  .string()
  .trim()
  .max(INPUT_LIMITS.contextMax, {
    message: `Keep the context to ${INPUT_LIMITS.contextMax} characters or fewer.`,
  });

const briefDraftSchema = z.object({
  contentType: z.enum(CONTENT_TYPES, {
    message: "Choose Song or Film.",
  }),
  topic: topicSchema,
  context: contextSchema,
  tone: z.enum(TONES, {
    message: "Choose one of the five tones.",
  }),
});

const generateRequestSchema = briefDraftSchema.extend({
  previousTitles: z
    .array(z.string().trim().min(1).max(INPUT_LIMITS.previousTitleMax))
    .max(INPUT_LIMITS.previousTitlesMax)
    .optional(),
});

export type BriefDraftErrors = Partial<
  Record<"contentType" | "topic" | "context" | "tone", string>
>;

export interface DraftValidationResult {
  success: boolean;
  errors: BriefDraftErrors;
  brief: BriefInput;
}

/**
 * Validates and normalizes the brief on the client before it is sent.
 * Returns the cleaned brief so the same shape reaches the API route.
 */
export function validateBriefDraft(draft: BriefInput): DraftValidationResult {
  const candidate: BriefInput = {
    contentType: draft.contentType,
    topic: sanitizeSingleLine(draft.topic),
    context: sanitizeMultiline(draft.context),
    tone: draft.tone,
  };

  const parsed = briefDraftSchema.safeParse(candidate);
  if (parsed.success) {
    return { success: true, errors: {}, brief: parsed.data };
  }

  const errors: BriefDraftErrors = {};
  for (const issue of parsed.error.issues) {
    const field = issue.path[0];
    if (
      (field === "contentType" ||
        field === "topic" ||
        field === "context" ||
        field === "tone") &&
      !errors[field]
    ) {
      errors[field] = issue.message;
    }
  }

  return { success: false, errors, brief: candidate };
}

export type ParseGenerateRequestResult =
  | { success: true; data: GenerateRequest }
  | { success: false; message: string; fields: Record<string, string> };

export function parseGenerateRequest(raw: unknown): ParseGenerateRequestResult {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    return {
      success: false,
      message: "Send a JSON object with a brief.",
      fields: {},
    };
  }

  const input = raw as Record<string, unknown>;
  const topic = typeof input.topic === "string" ? sanitizeSingleLine(input.topic) : input.topic;
  const context =
    typeof input.context === "string"
      ? sanitizeMultiline(input.context)
      : input.context === undefined
        ? ""
        : input.context;

  let previousTitles: unknown = undefined;
  if (Array.isArray(input.previousTitles)) {
    previousTitles = input.previousTitles.map((item) =>
      typeof item === "string" ? sanitizeSingleLine(item) : item,
    );
  } else if (input.previousTitles !== undefined) {
    previousTitles = input.previousTitles;
  }

  const candidate = {
    contentType: input.contentType,
    topic,
    context,
    tone: input.tone,
    ...(previousTitles !== undefined ? { previousTitles } : {}),
  };

  const parsed = generateRequestSchema.safeParse(candidate);
  if (parsed.success) {
    return {
      success: true,
      data: {
        contentType: parsed.data.contentType as ContentType,
        topic: parsed.data.topic,
        context: parsed.data.context,
        tone: parsed.data.tone as Tone,
        ...(parsed.data.previousTitles
          ? { previousTitles: parsed.data.previousTitles }
          : {}),
      },
    };
  }

  const fields: Record<string, string> = {};
  for (const issue of parsed.error.issues) {
    const key = issue.path[0];
    const field = typeof key === "string" ? key : "brief";
    if (!fields[field]) fields[field] = issue.message;
  }

  return {
    success: false,
    message: "Check the brief and try again.",
    fields,
  };
}
