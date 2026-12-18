import type { ContentType, Tone } from "../constants";
import type { BriefInput, GenerateRequest } from "../types";

export interface BriefFields {
  topic: string;
  context: string;
  tone: Tone;
}

export interface ContentFormState {
  activeType: ContentType;
  briefs: Record<ContentType, BriefFields>;
}

const emptyFields = (): BriefFields => ({ topic: "", context: "", tone: "cinematic" });

export const EMPTY_CONTENT_FORM_STATE: ContentFormState = {
  activeType: "song",
  briefs: { song: emptyFields(), film: emptyFields() },
};

/** The brief for the currently active content type, as a single flat object. */
export function briefFor(state: ContentFormState): BriefInput {
  return { contentType: state.activeType, ...state.briefs[state.activeType] };
}

/**
 * Applies an edit patch. Field edits land in the bucket that was active when the
 * patch was made; a contentType in the patch only moves the active selector, so
 * switching types never copies one type's inputs into the other.
 */
export function withBriefPatch(state: ContentFormState, patch: Partial<BriefInput>): ContentFormState {
  const fields: BriefFields = { ...state.briefs[state.activeType] };
  if (patch.topic !== undefined) fields.topic = patch.topic;
  if (patch.context !== undefined) fields.context = patch.context;
  if (patch.tone !== undefined) fields.tone = patch.tone;
  return {
    activeType: patch.contentType ?? state.activeType,
    briefs: { ...state.briefs, [state.activeType]: fields },
  };
}

/** Replaces one type's bucket (sample briefs, history restore) and activates it. */
export function withBriefForType(state: ContentFormState, brief: BriefInput): ContentFormState {
  return {
    activeType: brief.contentType,
    briefs: {
      ...state.briefs,
      [brief.contentType]: { topic: brief.topic, context: brief.context, tone: brief.tone },
    },
  };
}

/** Builds the API payload from exactly one brief snapshot. */
export function buildGeneratePayload(brief: BriefInput, previousTitles?: string[]): GenerateRequest {
  return {
    ...brief,
    ...(previousTitles && previousTitles.length > 0 ? { previousTitles } : {}),
  };
}

/**
 * True when the form brief no longer matches the brief a displayed draft was
 * generated from (topic, context, or tone edited, or the type switched).
 * Whitespace-only edits do not count.
 */
export function isBriefStale(current: BriefInput, generatedFor: BriefInput): boolean {
  if (current.contentType !== generatedFor.contentType) return true;
  return (
    current.topic.trim() !== generatedFor.topic.trim() ||
    current.context.trim() !== generatedFor.context.trim() ||
    current.tone !== generatedFor.tone
  );
}

export interface RequestGuard {
  /** Starts a new request and returns its id. Any earlier id stops being current. */
  begin: () => number;
  /** Makes every in-flight request stale (content type switch, restore, cancel). */
  invalidate: () => void;
  isCurrent: (id: number) => boolean;
}

export function createRequestGuard(): RequestGuard {
  let sequence = 0;
  return {
    begin: () => {
      sequence += 1;
      return sequence;
    },
    invalidate: () => {
      sequence += 1;
    },
    isCurrent: (id) => id === sequence,
  };
}
