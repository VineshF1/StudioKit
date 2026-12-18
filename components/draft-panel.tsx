"use client";

import { CONTENT_TYPE_LABELS, TONE_META } from "@/lib/constants";
import { formatClock, formatCopyAll, splitParagraphs } from "@/lib/client/format";
import { isBriefStale } from "@/lib/client/content-state";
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
  /** The brief currently in the form, used to flag results generated from an older brief. */
  currentBrief?: BriefInput;
  error: DraftErrorState | null;
  copiedKey: string | null;
  failedKey: string | null;
  onCopy: (key: string, text: string) => void;
  onSample: (sample: SampleBrief) => void;
  onRegenerate: () => void;
  onRetry: () => void;
}

const secondaryButton = "btn-secondary h-11 px-3.5 sm:h-9";
const iconButton = "icon-button h-11 w-11 sm:h-9 sm:w-9";
const sectionHeading =
  "text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink";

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
      className={`${secondaryButton} shrink-0`}
    >
      {copied ? (
        <CheckIcon size={15} className="text-success" />
      ) : (
        <CopyIcon size={15} />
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
      <h3 className="text-[28px] font-semibold leading-[1.08] tracking-[-0.02em] text-ink">
        Nothing on the page yet.
      </h3>
      <p className="mt-3 max-w-[62ch] text-[17px] leading-[1.55] text-muted">
        Fill in the brief on the left and press Generate draft.
      </p>

      <div className="mt-12">
        <p className="text-balance text-[19px] font-medium leading-[1.4] tracking-[-0.01em] text-ink">
          If you want a quick look first, start from one of these.
        </p>
        <ul className="mt-5 divide-y divide-line border-y border-line">
          {SAMPLE_BRIEFS.map((sample) => (
            <li key={sample.id}>
              <button
                type="button"
                onClick={() => onSample(sample)}
                className="sample-row px-1 py-4 sm:px-2 sm:py-5"
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] leading-[1.55] text-muted">
                    {sample.kind}
                  </span>
                  <span className="mt-0.5 block text-[17px] font-medium leading-[1.4] text-ink">
                    {sample.title}
                  </span>
                  <span className="mt-0.5 block text-[14px] leading-[1.55] text-muted">
                    {sample.summary}
                  </span>
                </span>
                <ArrowRightIcon size={16} className="sample-arrow shrink-0 text-muted" />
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
    <div aria-busy="true" aria-live="polite" className="sk-fade">
      <span className="sr-only">Writing your draft. This usually takes a few seconds.</span>
      <div aria-hidden="true">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex gap-2">
            <div className="sk-skeleton h-6 w-14" />
            <div className="sk-skeleton h-6 w-20" />
            <div className="sk-skeleton h-6 w-12" />
          </div>
          <div className="flex gap-2">
            <div className="sk-skeleton h-9 w-28" />
            <div className="sk-skeleton h-9 w-28" />
          </div>
        </div>

        <div className="mt-8 space-y-5 border-t border-line pt-7">
          <div className="sk-skeleton h-6 w-20" />
          {["w-[86%]", "w-[70%]", "w-[78%]"].map((width) => (
            <div key={width} className={`sk-skeleton h-5 ${width}`} />
          ))}
        </div>

        <div className="mt-10 space-y-4 border-t border-line pt-7">
          <div className="sk-skeleton h-6 w-28" />
          <div className="sk-skeleton h-4 w-full" />
          <div className="sk-skeleton h-4 w-full" />
          <div className="sk-skeleton h-4 w-[92%]" />
          <div className="sk-skeleton h-4 w-[64%]" />
        </div>

        <div className="mt-10 space-y-4 border-t border-line pt-7">
          <div className="sk-skeleton h-6 w-24" />
          <div className="flex flex-wrap gap-2">
            {["w-24", "w-20", "w-28", "w-24", "w-20", "w-28"].map((width, index) => (
              <div key={index} className={`sk-skeleton h-9 ${width}`} />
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
      className="sk-fade flex flex-col gap-4 rounded-[6px] border border-[color:var(--danger-line)] bg-[var(--danger-soft)] p-5 sm:flex-row sm:items-start sm:justify-between"
    >
      <div className="flex gap-3">
        <AlertIcon size={18} className="mt-1 shrink-0 text-danger" />
        <div>
          <h3 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
            The draft could not be generated.
          </h3>
          <p className="mt-2 max-w-[60ch] text-[17px] leading-[1.55] text-muted">
            {error.message}
          </p>
        </div>
      </div>
      <button type="button" onClick={onRetry} className={`${secondaryButton} shrink-0`}>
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
  currentBrief,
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
      <div className="mb-7 flex items-center justify-between gap-3 border-b border-line pb-4">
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
                    : "bg-muted"
            }`}
          />
          <h2 id="draft-heading" className="text-[14px] font-medium leading-[1.55] text-ink">
            Draft
          </h2>
        </div>
        <span className="text-[14px] leading-[1.55] text-muted">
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
              className="mb-7 flex flex-col gap-3 rounded-[6px] border border-[color:var(--danger-line)] bg-[var(--danger-soft)] p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex gap-3">
                <AlertIcon size={18} className="mt-0.5 shrink-0 text-danger" />
                <div>
                  <p className="text-[17px] font-medium leading-[1.45] text-ink">
                    The regeneration did not land. Your previous draft is still here.
                  </p>
                  <p className="mt-1 text-[14px] leading-[1.55] text-muted">{error.message}</p>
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
            <div className="tnum flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] leading-[1.55] text-muted">
              <span>{CONTENT_TYPE_LABELS[meta.brief.contentType]}</span>
              <span aria-hidden="true">·</span>
              <span className="max-w-[36ch] min-w-0 truncate" title={meta.brief.topic}>
                {meta.brief.topic}
              </span>
              <span aria-hidden="true">·</span>
              <span>{TONE_META[meta.brief.tone].label}</span>
              <span aria-hidden="true">·</span>
              <span>{formatClock(meta.createdAt)}</span>
              {currentBrief && isBriefStale(currentBrief, meta.brief) ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-medium text-ink">Brief changed</span>
                </>
              ) : null}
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

          <div className="mt-9 space-y-10">
            <section aria-labelledby="titles-heading">
              <h3 id="titles-heading" className={sectionHeading}>
                Titles
              </h3>
              <ol className="mt-4 border-t border-line">
                {result.titles.map((title, index) => {
                  const key = `title-${index}`;
                  const copied = copiedKey === key;
                  const failed = failedKey === key;
                  return (
                    <li
                      key={`${index}-${title}`}
                      className="flex items-start gap-3 border-b border-line py-3 sm:gap-4"
                    >
                      <p className="min-w-0 flex-1 py-1 text-[17px] font-medium leading-[1.45] text-ink">
                        {title}
                      </p>
                      <span
                        aria-hidden="true"
                        title={`${title.length} characters`}
                        className="tnum hidden pt-2 text-[14px] leading-[1.55] text-muted sm:inline"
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
                          <CheckIcon size={16} className="text-success" />
                        ) : (
                          <CopyIcon size={16} />
                        )}
                      </button>
                    </li>
                  );
                })}
              </ol>
            </section>

            <section aria-labelledby="description-heading">
              <div className="flex items-center justify-between gap-3">
                <h3 id="description-heading" className={sectionHeading}>
                  Description
                </h3>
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
                    className="max-w-[58ch] text-[17px] leading-[1.55] text-ink"
                  >
                    {paragraph}
                  </p>
                ))}
              </div>
            </section>

            <section aria-labelledby="hashtags-heading">
              <div className="flex items-center justify-between gap-3">
                <h3 id="hashtags-heading" className={sectionHeading}>
                  Hashtags
                </h3>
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
                        className={`tag-button h-11 px-3.5 sm:h-9 sm:px-3 ${
                          copied
                            ? "border-[color:var(--success)] text-success"
                            : failed
                              ? "border-[color:var(--danger-line)] text-danger"
                              : ""
                        }`}
                      >
                        {copied ? <CheckIcon size={14} /> : null}
                        <span>{tag}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-5 max-w-[68ch] text-[14px] leading-[1.55] text-muted">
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
