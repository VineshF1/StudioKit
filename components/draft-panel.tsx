"use client";

import { CONTENT_TYPE_LABELS, TONE_META } from "@/lib/constants";
import { formatClock, formatCopyAll, splitParagraphs } from "@/lib/client/format";
import { SAMPLE_BRIEFS, type SampleBrief } from "@/lib/client/samples";
import type { BriefInput, IdeaResult } from "@/lib/types";
import {
  AlertIcon,
  ArrowRightIcon,
  CheckIcon,
  CopyIcon,
  RefreshIcon,
  SpinnerIcon,
} from "./icons";

export type DraftStatus = "idle" | "loading" | "success" | "error";

export interface DraftMeta {
  brief: BriefInput;
  createdAt: number;
}

export interface DraftErrorState {
  code: string;
  message: string;
}

interface DraftPanelProps {
  status: DraftStatus;
  result: IdeaResult | null;
  meta: DraftMeta | null;
  error: DraftErrorState | null;
  copiedKey: string | null;
  failedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onSample: (sample: SampleBrief) => void;
  onRegenerate: () => void;
  onRetry: () => void;
}

const secondaryButton =
  "inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] border border-line bg-white/[0.04] px-3.5 text-[13px] font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-surface-hover disabled:cursor-not-allowed disabled:opacity-50";

const iconButton =
  "inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-ink-faint transition-colors duration-150 hover:bg-surface-hover hover:text-ink";

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

function SectionHeading({ number, id, title }: { number: string; id: string; title: string }) {
  return (
    <h3 id={id} className="flex items-baseline gap-3">
      <span className="tnum text-[12px] font-semibold text-accent">{number}</span>
      <span className="font-serif text-[24px] leading-none text-ink">{title}</span>
    </h3>
  );
}

function CopyTextButton({
  label,
  copied,
  failed,
  onClick,
}: {
  label: string;
  copied: boolean;
  failed: boolean;
  onClick: () => void;
}) {
  const shortLabel = label.replace(/^Copy\s+/i, "");
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={
        copied
          ? `${shortLabel} copied`
          : failed
            ? `Could not copy ${shortLabel.toLowerCase()}`
            : `Copy ${shortLabel.toLowerCase()}`
      }
      className={`${secondaryButton} h-8 px-2.5 text-[12.5px]`}
    >
      {copied ? (
        <CheckIcon size={14} className="text-success" />
      ) : (
        <CopyIcon size={14} />
      )}
      <span className={copied ? "text-success" : failed ? "text-danger" : undefined}>
        {copied ? "Copied" : failed ? "Press Ctrl+C" : "Copy"}
      </span>
    </button>
  );
}

function EmptyState({ onSample }: { onSample: (sample: SampleBrief) => void }) {
  return (
    <div className="sk-fade">
      <p className="eyebrow text-ink-muted">Draft 00</p>
      <h2 className="mt-2.5 font-serif text-[30px] leading-[1.08] text-ink">
        Nothing on the page yet.
      </h2>
      <p className="mt-3 max-w-[48ch] text-[15px] leading-[1.65] text-ink-muted">
        Fill in the brief on the left and press Generate draft. If you want a quick look
        first, start from one of these.
      </p>

      <div className="mt-8">
        <p className="eyebrow">Try a sample brief</p>
        <ul className="mt-3 space-y-2.5">
          {SAMPLE_BRIEFS.map((sample) => (
            <li key={sample.id}>
              <button
                type="button"
                onClick={() => onSample(sample)}
                className="group flex w-full cursor-pointer items-center gap-4 rounded-xl border border-line bg-white/[0.025] px-4 py-3.5 text-left transition-[border-color,background-color,transform] duration-150 hover:-translate-y-px hover:border-[color:var(--accent-line)] hover:bg-surface-raised"
              >
                <span className="inline-flex h-6 shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 text-[10.5px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                  {sample.kind}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-medium text-ink">
                    {sample.title}
                  </span>
                  <span className="mt-0.5 block text-[13px] leading-5 text-ink-faint">
                    {sample.summary}
                  </span>
                </span>
                <ArrowRightIcon
                  size={16}
                  className="shrink-0 text-ink-faint transition-[transform,color] duration-150 group-hover:translate-x-0.5 group-hover:text-accent"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function LoadingState() {
  return (
    <div aria-busy="true" aria-live="polite">
      <span className="sr-only">Writing your draft. This usually takes a few seconds.</span>
      <div aria-hidden="true">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-2.5">
            <div className="sk-skeleton h-3 w-24" />
            <div className="sk-skeleton h-3 w-40" />
          </div>
          <div className="flex gap-2">
            <div className="sk-skeleton h-9 w-24 rounded-[10px]" />
            <div className="sk-skeleton h-9 w-28 rounded-[10px]" />
          </div>
        </div>

        <div className="mt-8 space-y-3 border-t border-line pt-6">
          <div className="sk-skeleton h-5 w-24" />
          {["w-[88%]", "w-[70%]", "w-[80%]"].map((width) => (
            <div key={width} className="sk-skeleton h-[52px] w-full rounded-[10px]" />
          ))}
        </div>

        <div className="mt-8 space-y-3 border-t border-line pt-6">
          <div className="sk-skeleton h-5 w-36" />
          <div className="sk-skeleton h-4 w-full" />
          <div className="sk-skeleton h-4 w-full" />
          <div className="sk-skeleton h-4 w-[92%]" />
          <div className="sk-skeleton h-4 w-[64%]" />
        </div>

        <div className="mt-8 space-y-3 border-t border-line pt-6">
          <div className="sk-skeleton h-5 w-28" />
          <div className="flex flex-wrap gap-2">
            {["w-24", "w-20", "w-28", "w-24", "w-20", "w-28"].map((width, index) => (
              <div key={index} className={`sk-skeleton h-8 rounded-[8px] ${width}`} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ErrorState({ error, onRetry }: { error: DraftErrorState; onRetry: () => void }) {
  return (
    <div
      role="alert"
      className="sk-fade flex flex-col gap-4 rounded-2xl border border-[color:var(--danger-line)] bg-[var(--danger-soft)] p-5 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex gap-3">
        <AlertIcon size={17} className="mt-1 shrink-0 text-danger" />
        <div>
          <h2 className="font-serif text-[24px] leading-[1.2] text-ink">
            The draft could not be generated.
          </h2>
          <p className="mt-1.5 max-w-[48ch] text-[14.5px] leading-[1.6] text-ink-muted">
            {error.message}
          </p>
        </div>
      </div>
      <button type="button" onClick={onRetry} className={`${secondaryButton} h-10 shrink-0 px-4`}>
        <RefreshIcon size={15} />
        Retry
      </button>
    </div>
  );
}

export function DraftPanel({
  status,
  result,
  meta,
  error,
  copiedKey,
  failedKey,
  onCopy,
  onSample,
  onRegenerate,
  onRetry,
}: DraftPanelProps) {
  const busy = status === "loading" && result !== null;
  const showSkeleton = status === "loading" && result === null;
  const showEmpty = status === "idle" && result === null;
  const showErrorOnly = status === "error" && result === null && error !== null;

  return (
    <section
      aria-labelledby="draft-heading"
      aria-busy={busy || showSkeleton}
      className="panel min-w-0 p-6 sm:p-7"
    >
      <h2 id="draft-heading" className="sr-only">
        Draft
      </h2>

      <div className="mb-6 flex items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full ${
              status === "loading"
                ? "sk-pulse bg-accent"
                : status === "success"
                  ? "bg-success"
                  : status === "error"
                    ? "bg-danger"
                    : "bg-line-strong"
            }`}
          />
          <span className="eyebrow text-ink-muted">Draft</span>
        </div>
        <span className="eyebrow">
          {status === "loading"
            ? "Writing"
            : status === "success"
              ? "Ready"
              : status === "error"
                ? "Interrupted"
                : "Standing by"}
        </span>
      </div>

      {showSkeleton ? <LoadingState /> : null}
      {showEmpty ? <EmptyState onSample={onSample} /> : null}
      {showErrorOnly && error ? <ErrorState error={error} onRetry={onRetry} /> : null}

      {result && meta ? (
        <div className="sk-fade">
          {error ? (
            <div
              role="alert"
              className="mb-6 flex flex-col gap-3 rounded-[10px] border border-[color:var(--danger-line)] bg-[var(--danger-soft)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex gap-3">
                <AlertIcon size={17} className="mt-0.5 shrink-0 text-danger" />
                <div>
                  <p className="text-[14px] font-medium text-ink">
                    The regeneration did not land. Your previous draft is still here.
                  </p>
                  <p className="mt-0.5 text-[13.5px] leading-5 text-ink-muted">{error.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={onRetry}
                className={`${secondaryButton} shrink-0`}
                disabled={busy}
              >
                Retry
              </button>
            </div>
          ) : null}

          <div className="flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                <p className="eyebrow text-ink-muted">The draft</p>
                <span className="eyebrow">02 / Output</span>
              </div>
              <div className="tnum mt-2.5 flex flex-wrap items-center gap-2 text-[12.5px] text-ink-faint">
                <span className="inline-flex h-6 items-center rounded-full border border-line bg-white/[0.03] px-2.5 font-medium text-ink-muted">
                  {CONTENT_TYPE_LABELS[meta.brief.contentType]}
                </span>
                <span className="inline-flex h-6 items-center rounded-full border border-line bg-white/[0.03] px-2.5 font-medium text-ink-muted">
                  {TONE_META[meta.brief.tone].label}
                </span>
                <span className="pl-1">{formatClock(meta.createdAt)}</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => void onCopy("all", formatCopyAll(result))}
                className={secondaryButton}
              >
                {copiedKey === "all" ? (
                  <CheckIcon size={15} className="text-success" />
                ) : (
                  <CopyIcon size={15} />
                )}
                <span className={copiedKey === "all" ? "text-success" : undefined}>
                  {copiedKey === "all"
                    ? "Copied all"
                    : failedKey === "all"
                      ? "Select and copy"
                      : "Copy all"}
                </span>
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={onRegenerate}
                className={secondaryButton}
              >
                {busy ? <SpinnerIcon size={15} /> : <RefreshIcon size={15} />}
                {busy ? "Regenerating" : "Regenerate"}
              </button>
            </div>
          </div>

          <div className="mt-7 space-y-8">
            <section aria-labelledby="titles-heading">
              <SectionHeading number="01" id="titles-heading" title="Titles" />
              <ol className="mt-4 border-t border-line">
                {result.titles.map((title, index) => {
                  const key = `title-${index}`;
                  const copied = copiedKey === key;
                  const failed = failedKey === key;
                  return (
                    <li
                      key={`${index}-${title}`}
                      className="group -mx-2 grid grid-cols-[1.75rem_1fr_auto] items-start gap-x-2 rounded-xl border-b border-line px-2 py-4 transition-colors duration-150 hover:bg-white/[0.025] sm:grid-cols-[2rem_1fr_auto] sm:gap-x-3"
                    >
                      <span className="tnum pt-[3px] text-[12px] font-semibold text-accent">
                        {pad(index + 1)}
                      </span>
                      <p className="text-[17px] font-medium leading-[1.42] text-ink">
                        {title}
                      </p>
                      <div className="flex items-center gap-1">
                        <span
                          aria-hidden="true"
                          title={`${title.length} characters`}
                          className="tnum hidden text-[12px] text-ink-faint sm:inline"
                        >
                          {title.length}
                        </span>
                        <button
                          type="button"
                          onClick={() => void onCopy(key, title)}
                          aria-label={
                            copied
                              ? `Title ${index + 1} copied`
                              : failed
                                ? `Could not copy title ${index + 1}`
                                : `Copy title ${index + 1}`
                          }
                          className={iconButton}
                        >
                          {copied ? (
                            <CheckIcon size={15} className="text-success" />
                          ) : (
                            <CopyIcon size={15} />
                          )}
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </section>

            <section aria-labelledby="description-heading">
              <div className="flex items-center justify-between gap-3">
                <SectionHeading number="02" id="description-heading" title="Description" />
                <CopyTextButton
                  label="Copy description"
                  copied={copiedKey === "description"}
                  failed={failedKey === "description"}
                  onClick={() => void onCopy("description", result.description)}
                />
              </div>
              <div className="mt-4 space-y-4 border-t border-line pt-5">
                {splitParagraphs(result.description).map((paragraph, index) => (
                  <p
                    key={index}
                    className="max-w-[68ch] text-[15.5px] leading-[1.7] text-ink-muted"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>

            <section aria-labelledby="hashtags-heading">
              <div className="flex items-center justify-between gap-3">
                <SectionHeading number="03" id="hashtags-heading" title="Hashtags" />
                <CopyTextButton
                  label="Copy hashtags"
                  copied={copiedKey === "hashtags"}
                  failed={failedKey === "hashtags"}
                  onClick={() => void onCopy("hashtags", result.hashtags.join(" "))}
                />
              </div>
              <ul className="mt-4 flex flex-wrap gap-2 border-t border-line pt-5">
                {result.hashtags.map((tag, index) => {
                  const key = `tag-${index}`;
                  const copied = copiedKey === key;
                  const failed = failedKey === key;
                  return (
                    <li key={`${tag}-${index}`}>
                      <button
                        type="button"
                        onClick={() => void onCopy(key, tag)}
                        aria-label={
                          copied
                            ? `${tag} copied`
                            : failed
                              ? `Could not copy ${tag}`
                              : `Copy ${tag}`
                        }
                        className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-medium transition-colors duration-150 ${
                          copied
                            ? "border-[color:var(--success)] bg-surface-hover text-ink"
                            : failed
                              ? "border-[color:var(--danger-line)] bg-surface-hover text-ink"
                              : "border-line bg-surface-raised text-ink-muted hover:border-line-strong hover:text-ink"
                        }`}
                      >
                        {copied ? <CheckIcon size={13} className="text-success" /> : null}
                        <span>{tag}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-4 text-[12.5px] leading-5 text-ink-faint">
                Click a tag to copy it on its own, or copy the full set to paste under your
                description.
              </p>
            </section>
          </div>
        </div>
      ) : null}
    </section>
  );
}
