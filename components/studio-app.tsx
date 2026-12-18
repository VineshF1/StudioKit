"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { BriefInput, GenerateSuccessBody, IdeaResult, ApiErrorBody } from "@/lib/types";
import type { BriefDraftErrors } from "@/lib/validation";
import { validateBriefDraft } from "@/lib/validation";
import {
  briefFor,
  buildGeneratePayload,
  createRequestGuard,
  isBriefStale,
  EMPTY_CONTENT_FORM_STATE,
  withBriefForType,
  withBriefPatch,
  type ContentFormState,
} from "@/lib/client/content-state";
import { SAMPLE_BRIEFS, type SampleBrief } from "@/lib/client/samples";
import type { HistoryEntry } from "@/lib/client/history";
import { useCopyFeedback } from "@/lib/client/use-copy";
import { useHistory } from "@/lib/client/use-history";
import { BriefPanel } from "./brief-panel";
import { DraftPanel, type DraftErrorState, type DraftMeta, type DraftStatus } from "./draft-panel";
import { Hero } from "./hero";
import { HistorySheet } from "./history-sheet";
import { SiteFooter } from "./site-footer";
import { SiteHeader } from "./site-header";

const FALLBACK_ERROR = "Something went wrong while writing the draft. Try again in a moment.";

export function StudioApp() {
  const [formState, setFormState] = useState<ContentFormState>(EMPTY_CONTENT_FORM_STATE);
  const brief = useMemo(() => briefFor(formState), [formState]);
  const [errors, setErrors] = useState<BriefDraftErrors>({});
  const [status, setStatus] = useState<DraftStatus>("idle");
  const [result, setResult] = useState<IdeaResult | null>(null);
  const [meta, setMeta] = useState<DraftMeta | null>(null);
  const [error, setError] = useState<DraftErrorState | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [announcement, setAnnouncement] = useState({ text: "", id: 0 });

  const topicRef = useRef<HTMLInputElement>(null);
  const contextRef = useRef<HTMLTextAreaElement>(null);
  const generateRef = useRef<HTMLButtonElement>(null);
  const workspaceRef = useRef<HTMLElement>(null);
  const historyButtonRef = useRef<HTMLButtonElement>(null);
  const draftRef = useRef<HTMLDivElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const [requestGuard] = useState(createRequestGuard);
  const inFlightRef = useRef(false);

  const { copiedKey, failedKey, copy } = useCopyFeedback();
  const { entries, add, remove, undoRemove, deleted, dismissUndo, clear } = useHistory();

  const announce = useCallback((text: string) => {
    setAnnouncement((prev) => ({ text, id: prev.id + 1 }));
  }, []);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const focusFirstError = useCallback((nextErrors: BriefDraftErrors) => {
    if (nextErrors.topic) {
      topicRef.current?.focus();
    } else if (nextErrors.context) {
      contextRef.current?.focus();
    }
  }, []);

  /** Aborts any in-flight request and makes its late response stale. */
  const cancelInFlight = useCallback(() => {
    abortRef.current?.abort();
    requestGuard.invalidate();
    inFlightRef.current = false;
  }, [requestGuard]);

  const handleChange = useCallback(
    (patch: Partial<BriefInput>) => {
      const switchingType = patch.contentType !== undefined && patch.contentType !== formState.activeType;
      if (switchingType) {
        // The other type starts from its own saved inputs; any result or request
        // belonging to the previous type must not carry over or land afterwards.
        cancelInFlight();
        setResult(null);
        setMeta(null);
        setError(null);
        setStatus("idle");
        setErrors({});
      }
      setFormState((prev) => withBriefPatch(prev, patch));
      if (switchingType) return;
      setErrors((prev) => {
        const keys = Object.keys(patch) as Array<keyof BriefDraftErrors>;
        if (!keys.some((key) => prev[key])) return prev;
        const next = { ...prev };
        for (const key of keys) delete next[key];
        return next;
      });
    },
    [cancelInFlight, formState.activeType],
  );

  const runGeneration = useCallback(
    async (source: "fresh" | "regenerate") => {
      const isRegen =
        source === "regenerate" &&
        meta !== null &&
        result !== null &&
        !isBriefStale(brief, meta.brief);
      const baseBrief = isRegen && meta ? meta.brief : brief;
      const previousTitles = isRegen && result ? result.titles : undefined;

      const validation = validateBriefDraft(baseBrief);
      if (!validation.success) {
        if (isRegen) {
          setError({ code: "invalid_input", message: "This draft's brief is missing a valid topic. Edit the brief, then generate again." });
          setStatus("error");
        } else {
          setErrors(validation.errors);
          focusFirstError(validation.errors);
        }
        return;
      }

      if (inFlightRef.current) return;
      inFlightRef.current = true;

      const usedBrief = validation.brief;
      const previousResult = result;
      const previousMeta = meta;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      const seq = requestGuard.begin();

      setErrors({});
      setError(null);
      setStatus("loading");
      if (!isRegen) {
        setResult(null);
        setMeta(null);
        // Bring the start of the generation section into view instead of leaving
        // the user scrolled to the bottom of the brief form.
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        draftRef.current?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
      }

      try {
        const response = await fetch("/api/generate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(buildGeneratePayload(usedBrief, previousTitles)),
          signal: controller.signal,
        });

        let payload: unknown = null;
        try {
          payload = await response.json();
        } catch {
          payload = null;
        }
        if (!requestGuard.isCurrent(seq)) return;

        if (!response.ok) {
          const body = (payload as ApiErrorBody | null)?.error;
          if (response.status === 400 && body?.fields && !isRegen) {
            const fieldErrors: BriefDraftErrors = {};
            for (const [key, message] of Object.entries(body.fields)) {
              if (key === "topic" || key === "context" || key === "tone" || key === "contentType") {
                fieldErrors[key] = message;
              }
            }
            if (Object.keys(fieldErrors).length > 0) {
              setErrors(fieldErrors);
              focusFirstError(fieldErrors);
              setResult(previousResult);
              setMeta(previousMeta);
              setStatus(previousResult ? "success" : "idle");
              return;
            }
          }
          setError({
            code: body?.code ?? `http_${response.status}`,
            message: body?.message ?? FALLBACK_ERROR,
          });
          setStatus("error");
          return;
        }

        const nextResult = (payload as GenerateSuccessBody | null)?.result;
        if (
          !nextResult ||
          !Array.isArray(nextResult.titles) ||
          typeof nextResult.description !== "string" ||
          !Array.isArray(nextResult.hashtags)
        ) {
          setError({
            code: "invalid_response",
            message: "The server sent back a draft in an unexpected shape. Try again.",
          });
          setStatus("error");
          return;
        }

        const createdAt = Date.now();
        setResult(nextResult);
        setMeta({ brief: usedBrief, createdAt });
        setStatus("success");
        setError(null);
        add(usedBrief, nextResult);
        announce(
          `Draft ready: ${nextResult.titles.length} titles, one description, ${nextResult.hashtags.length} hashtags.`,
        );
      } catch (thrown) {
        if (!requestGuard.isCurrent(seq)) return;
        if ((thrown as { name?: string } | null)?.name === "AbortError") return;
        setError({
          code: "network_error",
          message: "StudioKit could not reach the server. Check the connection and try again.",
        });
        setStatus("error");
      } finally {
        // A superseded request must not clear the in-flight flag of a newer one.
        if (requestGuard.isCurrent(seq)) inFlightRef.current = false;
      }
    },
    [add, announce, brief, focusFirstError, meta, requestGuard, result],
  );

  const handleSubmit = useCallback(() => {
    void runGeneration("fresh");
  }, [runGeneration]);

  const handleRegenerate = useCallback(() => {
    void runGeneration("regenerate");
  }, [runGeneration]);

  const handleRetry = useCallback(() => {
    const isRegen = meta !== null && result !== null;
    void runGeneration(isRegen ? "regenerate" : "fresh");
  }, [meta, result, runGeneration]);

  const handleSample = useCallback(
    (sample: SampleBrief) => {
      cancelInFlight();
      setResult(null);
      setMeta(null);
      setError(null);
      setStatus("idle");
      setFormState((prev) => withBriefForType(prev, sample.brief));
      setErrors({});
      announce(`Sample brief loaded: ${sample.title}.`);
      generateRef.current?.focus();
    },
    [announce, cancelInFlight],
  );

  const handleHeroSample = useCallback(() => {
    const sample = SAMPLE_BRIEFS[0];
    if (!sample) return;
    handleSample(sample);
    workspaceRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [handleSample]);

  const handleCopy = useCallback(
    async (key: string, text: string) => {
      const ok = await copy(key, text);
      if (!ok) {
        announce("Copy did not work. Select the text and copy it manually.");
        return;
      }
      if (key === "all") announce("Full draft copied.");
      else if (key === "description") announce("Description copied.");
      else if (key === "hashtags") announce("All hashtags copied.");
      else if (key.startsWith("title-")) announce(`Title ${Number(key.slice(6)) + 1} copied.`);
      else if (key.startsWith("tag-")) announce(`${text} copied.`);
      else announce("Copied.");
    },
    [announce, copy],
  );

  const handleRestoreEntry = useCallback(
    (entry: HistoryEntry) => {
      cancelInFlight();
      setFormState((prev) => withBriefForType(prev, entry.brief));
      setErrors({});
      setResult(entry.result);
      setMeta({ brief: entry.brief, createdAt: entry.createdAt });
      setError(null);
      setStatus("success");
      setHistoryOpen(false);
      announce(`Restored draft: ${entry.brief.topic}.`);
    },
    [announce, cancelInFlight],
  );

  return (
    <div className="flex min-h-full flex-1 flex-col">
      <SiteHeader
        historyCount={entries.length}
        onOpenHistory={() => setHistoryOpen(true)}
        historyButtonRef={historyButtonRef}
      />

      <main className="flex-1">
        <Hero onUseSample={handleHeroSample} />

        <section
          id="workspace"
          ref={workspaceRef}
          aria-labelledby="workspace-heading"
          className="scroll-mt-20 border-t border-line"
        >
          <div className="mx-auto w-full max-w-[1360px] px-6 pb-20 pt-16 sm:px-10 sm:pb-24 sm:pt-20 lg:px-12 lg:pt-24">
            <h2
              id="workspace-heading"
              className="text-[clamp(34px,4.2vw,48px)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink"
            >
              Brief in. Draft out.
            </h2>

            <div className="mt-9 grid grid-cols-12 gap-x-6 gap-y-3 lg:mt-10">
              <p className="col-span-12 text-[14px] leading-[1.55] text-muted lg:col-span-3">
                No sign-up. Your last 20 drafts stay in this browser.
              </p>
              <p className="col-span-12 max-w-[60ch] text-[17px] leading-[1.55] text-muted lg:col-span-8 lg:col-start-4">
                Song or film, topic, tone, optional context. Press Generate draft and the draft
                lands on the right.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 items-start gap-6 lg:mt-16 lg:grid-cols-12 lg:gap-8">
              <div className="sk-rise-1 min-w-0 lg:col-span-5">
                <BriefPanel
                  brief={brief}
                  errors={errors}
                  loading={status === "loading"}
                  onChange={handleChange}
                  onSubmit={handleSubmit}
                  topicRef={topicRef}
                  contextRef={contextRef}
                  generateRef={generateRef}
                />
              </div>
              <div ref={draftRef} className="sk-rise-2 min-w-0 scroll-mt-24 lg:col-span-7">
                <DraftPanel
                  status={status}
                  result={result}
                  meta={meta}
                  currentBrief={brief}
                  error={error}
                  copiedKey={copiedKey}
                  failedKey={failedKey}
                  onCopy={handleCopy}
                  onSample={handleSample}
                  onRegenerate={handleRegenerate}
                  onRetry={handleRetry}
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      <SiteFooter />

      <HistorySheet
        open={historyOpen}
        onOpenChange={setHistoryOpen}
        entries={entries}
        deleted={deleted}
        onRestore={handleRestoreEntry}
        onDelete={(id) => remove(id)}
        onUndoDelete={undoRemove}
        onDismissUndo={dismissUndo}
        onClearAll={clear}
        returnFocusRef={historyButtonRef}
      />

      <div aria-live="polite" role="status" className="sr-only">
        <span key={announcement.id}>{announcement.text}</span>
      </div>
    </div>
  );
}
