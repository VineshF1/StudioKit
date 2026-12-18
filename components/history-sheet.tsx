"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useState, type RefObject } from "react";
import { CONTENT_TYPE_LABELS, TONE_META } from "@/lib/constants";
import { formatRelative } from "@/lib/client/format";
import type { HistoryEntry } from "@/lib/client/history";
import type { DeletedEntry } from "@/lib/client/use-history";
import { CloseIcon, TrashIcon, UndoIcon } from "./icons";

interface HistorySheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  entries: HistoryEntry[];
  deleted: DeletedEntry | null;
  onRestore: (entry: HistoryEntry) => void;
  onDelete: (id: string) => void;
  onUndoDelete: () => void;
  onDismissUndo: () => void;
  onClearAll: () => void;
  returnFocusRef?: RefObject<HTMLButtonElement | null>;
}

export function HistorySheet({
  open,
  onOpenChange,
  entries,
  deleted,
  onRestore,
  onDelete,
  onUndoDelete,
  onDismissUndo,
  onClearAll,
  returnFocusRef,
}: HistorySheetProps) {
  const [confirmingClear, setConfirmingClear] = useState(false);

  useEffect(() => {
    if (!deleted) return;
    const timer = setTimeout(onDismissUndo, 5000);
    return () => clearTimeout(timer);
  }, [deleted, onDismissUndo]);

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setConfirmingClear(false);
    onOpenChange(nextOpen);
  };

  return (
    <Dialog.Root open={open} onOpenChange={handleOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="sk-overlay fixed inset-0 z-40 bg-[var(--overlay)]" />
        <Dialog.Content
          className="sk-drawer fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-ground shadow-[-24px_0_60px_rgba(0,0,0,0.45)] focus:outline-none sm:max-w-[400px]"
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 pb-5 pt-5 sm:px-6">
            <div>
              <Dialog.Title className="text-[28px] font-semibold leading-[1.08] tracking-[-0.02em] text-ink">
                History
              </Dialog.Title>
              <Dialog.Description className="mt-2 max-w-[38ch] text-[14px] leading-[1.55] text-muted">
                Stored in this browser only. The last 20 drafts stay here until you delete
                them or clear browser data.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close history"
                className="icon-button h-11 w-11"
              >
                <CloseIcon size={17} />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain">
            {entries.length === 0 ? (
              <div className="px-5 py-10 sm:px-6">
                <p className="text-[24px] font-semibold leading-[1.15] tracking-[-0.02em] text-ink">
                  No drafts saved yet.
                </p>
                <p className="mt-2.5 max-w-[36ch] text-[17px] leading-[1.55] text-muted">
                  Each draft you generate lands here, so you can bring one back, copy from
                  it, or clear it out.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {entries.map((entry) => {
                  const meta = `${CONTENT_TYPE_LABELS[entry.brief.contentType]} · ${TONE_META[entry.brief.tone].label}`;
                  return (
                    <li key={entry.id} className="flex items-stretch gap-1 px-2 sm:px-3">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmingClear(false);
                          onRestore(entry);
                        }}
                        className="history-row min-w-0 flex-1 cursor-pointer rounded-[6px] px-3 py-3.5 text-left"
                        aria-label={`Restore draft: ${entry.brief.topic}`}
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="text-[14px] leading-[1.55] text-muted">{meta}</span>
                          <span className="tnum shrink-0 text-[14px] leading-[1.55] text-muted">
                            {formatRelative(entry.createdAt)}
                          </span>
                        </span>
                        <span className="mt-1 block break-words text-[17px] font-medium leading-[1.4] text-ink">
                          {entry.brief.topic}
                        </span>
                        <span className="mt-1 block truncate text-[14px] leading-[1.55] text-muted">
                          {entry.result.titles[0]}
                        </span>
                        <span className="mt-2 block text-[14px] font-medium leading-[1.55] text-ink">
                          Restore
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmingClear(false);
                          onDelete(entry.id);
                        }}
                        aria-label={`Delete draft: ${entry.brief.topic}`}
                        className="icon-button icon-button-danger my-2 h-11 w-11 self-start"
                      >
                        <TrashIcon size={16} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-line px-5 py-4 sm:px-6">
            {deleted ? (
              <div className="sk-fade flex items-center justify-between gap-3 rounded-[6px] border border-line bg-surface px-3.5 py-2.5">
                <p className="min-w-0 truncate text-[14px] leading-[1.55] text-muted">
                  Deleted <span className="text-ink">{deleted.entry.brief.topic}</span>
                </p>
                <button
                  type="button"
                  onClick={onUndoDelete}
                  className="btn-secondary h-11 shrink-0 px-3 sm:h-9"
                >
                  <UndoIcon size={14} />
                  Undo
                </button>
              </div>
            ) : entries.length > 0 ? (
              <div className="flex min-h-11 items-center justify-between gap-3">
                <p className="tnum text-[14px] leading-[1.55] text-muted">
                  {entries.length} {entries.length === 1 ? "draft" : "drafts"} saved
                </p>
                {confirmingClear ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingClear(false)}
                      className="row-button inline-flex h-11 cursor-pointer items-center rounded-[6px] px-3 text-[14px] font-medium text-muted sm:h-9"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmingClear(false);
                      }}
                      className="btn-secondary h-11 border-[color:var(--danger-line)] px-3 text-danger sm:h-9"
                    >
                      Yes, clear all
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingClear(true)}
                    className="row-button inline-flex h-11 cursor-pointer items-center rounded-[6px] px-3 text-[14px] font-medium text-muted sm:h-9"
                  >
                    Clear all
                  </button>
                )}
              </div>
            ) : (
              <p className="text-[14px] leading-[1.55] text-muted">Nothing stored yet.</p>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
