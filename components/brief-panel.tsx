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

const fieldBase =
  "w-full rounded-xl border border-line bg-surface-raised px-4 py-[14px] text-[16px] leading-snug text-ink placeholder:text-ink-faint transition-[border-color,box-shadow] duration-150 hover:border-line-strong focus:border-accent focus:shadow-[0_0_0_3px_var(--accent-ring)] focus-visible:outline-none aria-[invalid=true]:border-[color:var(--danger)] aria-[invalid=true]:focus:shadow-[0_0_0_3px_var(--danger-ring)] sm:text-[15px]";

const TYPE_ICONS: Record<ContentType, typeof MusicIcon> = {
  song: MusicIcon,
  film: FilmIcon,
};

const noopUnsubscribe = () => {};
const subscribePlatform = () => noopUnsubscribe;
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
      className="brief-card panel p-6 sm:p-7"
    >
      <div className="flex items-baseline justify-between gap-4">
        <p className="eyebrow text-ink-muted">The call sheet</p>
        <span className="eyebrow">01 / Brief</span>
      </div>
      <h2 id="brief-heading" className="mt-2.5 font-serif text-[28px] leading-[1.1] text-ink">
        Set up the brief
      </h2>

      <form
        noValidate
        className="mt-7 space-y-6"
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
          <legend className="mb-2 text-[13px] font-medium text-ink-muted">Content type</legend>
          <RadioGroup.Root
            aria-label="Content type"
            value={brief.contentType}
            onValueChange={(value) => onChange({ contentType: value as ContentType })}
            className="relative grid grid-cols-2 gap-1 rounded-[14px] border border-line bg-black/25 p-1.5"
          >
            <span
              aria-hidden="true"
              className={`pointer-events-none absolute inset-y-1.5 left-1.5 w-[calc(50%-8px)] rounded-[10px] border border-line-strong bg-surface-hover shadow-[inset_0_1px_0_rgba(255,255,255,0.07)] transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                brief.contentType === "film" ? "translate-x-[calc(100%+0.25rem)]" : "translate-x-0"
              }`}
            />
            {CONTENT_TYPES.map((type) => {
              const TypeIcon = TYPE_ICONS[type];
              return (
                <RadioGroup.Item
                  key={type}
                  value={type}
                  className="relative z-10 inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-transparent text-[14.5px] font-medium text-ink-muted transition-colors duration-200 hover:text-ink data-[state=checked]:text-ink"
                >
                  <TypeIcon size={15} className="opacity-80" />
                  {CONTENT_TYPE_LABELS[type]}
                </RadioGroup.Item>
              );
            })}
          </RadioGroup.Root>
        </fieldset>

        <div>
          <div className="mb-2 flex items-baseline justify-between gap-3">
            <label htmlFor="topic" className="text-[13px] font-medium text-ink-muted">
              Topic
            </label>
            <span className="text-[12px] text-ink-faint">Song or film title, or the idea</span>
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
            className={fieldBase}
          />
          {errors.topic ? (
            <p id="topic-error" role="alert" className="mt-2 text-[13px] leading-5 text-danger">
              {errors.topic}
            </p>
          ) : null}
        </div>

        <div>
          <label htmlFor="context" className="mb-2 block text-[13px] font-medium text-ink-muted">
            Context <span className="font-normal text-ink-faint">(optional)</span>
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
            aria-describedby={errors.context ? "context-error context-help" : "context-help"}
            className={`${fieldBase} min-h-24 resize-y`}
          />
          <div className="mt-2 flex items-start justify-between gap-3">
            {errors.context ? (
              <p id="context-error" role="alert" className="text-[13px] leading-5 text-danger">
                {errors.context}
              </p>
            ) : (
              <p id="context-help" className="text-[12.5px] leading-5 text-ink-faint">
                The model will not invent dates, awards, or links beyond what you write here.
              </p>
            )}
            <span
              id="context-counter"
              className={`tnum shrink-0 pt-px text-right text-[12px] leading-5 ${
                contextOver || errors.context ? "text-danger" : "text-ink-faint"
              }`}
            >
              {contextLength}/{INPUT_LIMITS.contextMax}
            </span>
          </div>
        </div>

        <fieldset>
          <legend className="mb-2 text-[13px] font-medium text-ink-muted">Tone</legend>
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
                className="inline-flex h-10 cursor-pointer items-center rounded-full border border-line bg-surface-raised px-3.5 text-[13.5px] font-medium text-ink-muted transition-[border-color,background-color,color,box-shadow] duration-150 hover:border-line-strong hover:text-ink data-[state=checked]:border-[color:var(--accent-line)] data-[state=checked]:bg-accent-soft data-[state=checked]:text-ink data-[state=checked]:shadow-[0_8px_24px_-14px_rgba(240,113,74,0.8)]"
              >
                {TONE_META[tone].label}
              </RadioGroup.Item>
            ))}
          </RadioGroup.Root>
          <p aria-live="polite" className="mt-2.5 min-h-5 text-[13px] leading-5 text-ink-faint">
            {toneHint}
          </p>
        </fieldset>

        <button
          ref={generateRef}
          type="submit"
          disabled={loading}
          aria-busy={loading}
          className="btn-primary inline-flex h-12 w-full cursor-pointer items-center justify-between rounded-xl pl-5 pr-4 text-[15px] font-semibold text-accent-ink transition-[transform,filter,opacity] duration-150 hover:-translate-y-px active:translate-y-px disabled:cursor-not-allowed disabled:opacity-45 disabled:hover:translate-y-0 disabled:active:translate-y-0"
        >
          <span>{loading ? "Writing draft" : "Generate draft"}</span>
          {loading ? (
            <SpinnerIcon size={17} />
          ) : (
            <span className="kbd-hint inline-flex h-6 items-center rounded-md bg-[rgba(26,13,8,0.16)] px-2 font-semibold">
              {shortcut}
            </span>
          )}
        </button>
      </form>
    </section>
  );
}
