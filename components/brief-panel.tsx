"use client";

import * as RadioGroup from "@radix-ui/react-radio-group";
import { useSyncExternalStore, type RefObject } from "react";
import {
  CONTENT_TYPES,
  CONTENT_TYPE_LABELS,
  INPUT_LIMITS,
  TONE_META,
  TONES,
  type ContentType,
  type Tone,
} from "@/lib/constants";
import type { BriefInput } from "@/lib/types";
import type { BriefDraftErrors } from "@/lib/validation";
import { FilmIcon, MusicIcon, SpinnerIcon } from "./icons";

interface BriefPanelProps {
  brief: BriefInput;
  errors: BriefDraftErrors;
  loading: boolean;
  onChange: (patch: Partial<BriefInput>) => void;
  onSubmit: () => void;
  topicRef: RefObject<HTMLInputElement | null>;
  contextRef: RefObject<HTMLTextAreaElement | null>;
  generateRef: RefObject<HTMLButtonElement | null>;
}

const TYPE_ICONS: Record<ContentType, typeof MusicIcon> = {
  song: MusicIcon,
  film: FilmIcon,
};

const unsubscribe = () => {};
const subscribePlatform = () => unsubscribe;
const getShortcutServerSnapshot = () => "Ctrl \u21B5";
const getShortcutSnapshot = () => {
  const platform = `${navigator.platform ?? ""} ${navigator.userAgent ?? ""}`;
  return /Mac|iPhone|iPad|iPod/i.test(platform) ? "\u2318 \u21B5" : "Ctrl \u21B5";
};

export function BriefPanel({
  brief,
  errors,
  loading,
  onChange,
  onSubmit,
  topicRef,
  contextRef,
  generateRef,
}: BriefPanelProps) {
  const shortcut = useSyncExternalStore(
    subscribePlatform,
    getShortcutSnapshot,
    getShortcutServerSnapshot,
  );

  const contextLength = brief.context.length;
  const contextOver = contextLength > INPUT_LIMITS.contextMax;
  const toneHint = TONE_META[brief.tone].hint;

  return (
    <section
      aria-labelledby="brief-heading"
      className="brief-sticky panel min-w-0 p-6 sm:p-7"
    >
      <h2
        id="brief-heading"
        className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink"
      >
        Set up the brief
      </h2>

      <form
        noValidate
        className="mt-7 space-y-7"
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
            event.preventDefault();
            onSubmit();
          }
        }}
      >
        <fieldset>
          <legend className="mb-2 text-[14px] font-medium leading-[1.55] text-ink">
            Content type
          </legend>
          <RadioGroup.Root
            aria-label="Content type"
            value={brief.contentType}
            onValueChange={(value) => onChange({ contentType: value as ContentType })}
            className="relative grid grid-cols-2 gap-1 rounded-[6px] border border-line bg-ground p-1"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-[6px] border border-line bg-surface transition-[translate] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] ${
                brief.contentType === "film" ? "translate-x-[calc(100%+0.25rem)]" : "translate-x-0"
              }`}
            />
            {CONTENT_TYPES.map((type) => {
              const TypeIcon = TYPE_ICONS[type];
              return (
                <RadioGroup.Item
                  key={type}
                  value={type}
                  className="relative z-10 inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[6px] text-[15px] font-medium text-muted transition-colors duration-150 data-[state=checked]:text-ink"
                >
                  <TypeIcon size={16} />
                  {CONTENT_TYPE_LABELS[type]}
                </RadioGroup.Item>
              );
            })}
          </RadioGroup.Root>
        </fieldset>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor="topic" className="text-[14px] font-medium leading-[1.55] text-ink">
              Topic
            </label>
            <span className="text-[14px] leading-[1.55] text-muted">
              Song or film title, or the idea
            </span>
          </div>
          <input
            ref={topicRef}
            id="topic"
            name="topic"
            type="text"
            autoComplete="off"
            value={brief.topic}
            onChange={(event) => onChange({ topic: event.target.value })}
            placeholder="e.g. Midnight on the Last Train Home"
            aria-invalid={errors.topic ? true : undefined}
            aria-describedby={errors.topic ? "topic-error" : undefined}
            className="field h-12 px-4"
          />
          {errors.topic ? (
            <p id="topic-error" role="alert" className="mt-2 text-[14px] leading-[1.55] text-danger">
              {errors.topic}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="context" className="mb-2 block text-[14px] font-medium leading-[1.55] text-ink">
            Context <span className="font-normal text-muted">(optional)</span>
          </label>
          <textarea
            ref={contextRef}
            id="context"
            name="context"
            rows={4}
            value={brief.context}
            onChange={(event) => onChange({ context: event.target.value })}
            placeholder="Genre, mood, artist, audience, or film details. Only facts you add here will be used."
            aria-invalid={errors.context ? true : undefined}
            aria-describedby={
              errors.context ? "context-error context-help" : "context-help context-counter"
            }
            className="field min-h-28 resize-y px-4 py-3"
          />
          <div className="mt-2 flex items-start justify-between gap-3">
            {errors.context ? (
              <p id="context-error" role="alert" className="text-[14px] leading-[1.55] text-danger">
                {errors.context}
              </p>
            ) : (
              <p id="context-help" className="text-[14px] leading-[1.55] text-muted">
                The model will not invent dates, awards, or links beyond what you write here.
              </p>
            )}
            <span
              id="context-counter"
              className={`tnum shrink-0 text-[14px] leading-[1.55] ${
                contextOver || errors.context ? "text-danger" : "text-muted"
              }`}
            >
              {contextLength}/{INPUT_LIMITS.contextMax}
            </span>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-[14px] font-medium leading-[1.55] text-ink">Tone</legend>
          <RadioGroup.Root
            aria-label="Tone"
            value={brief.tone}
            onValueChange={(value) => onChange({ tone: value as Tone })}
            className="flex flex-wrap gap-2"
          >
            {TONES.map((tone) => (
              <RadioGroup.Item
                key={tone}
                value={tone}
                className="tag-button h-11 px-4 text-muted data-[state=checked]:border-ink data-[state=checked]:bg-ground data-[state=checked]:text-ink"
              >
                {TONE_META[tone].label}
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
          <p aria-live="polite" className="mt-3 min-h-5 text-[14px] leading-[1.55] text-muted">
            {toneHint}
          </p>
        </fieldset>

        <button
          ref={generateRef}
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="btn-primary h-12 w-full px-5 text-[16px] font-semibold"
        >
          <span>{loading ? "Writing draft" : "Generate draft"}</span>
          {loading ? (
            <SpinnerIcon size={17} />
          ) : (
            <span className="tnum inline-flex h-6 items-center rounded-[6px] border border-[rgba(17,17,17,0.28)] px-2 text-[13px] font-medium">
              {shortcut}
            </span>
          )}
        </button>
      </form>
    </section>
  );
}
