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
        <Dialog.Overlay className="sk-overlay fixed inset-0 z-40 bg-[var(--overlay)] backdrop-blur-[3px]" />
        <Dialog.Content
          className="sk-drawer fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-[linear-gradient(180deg,#171411_0%,#0f0d0b_100%)] shadow-[-32px_0_80px_rgba(0,0,0,0.55)] focus:outline-none sm:max-w-[400px]"
          onCloseAutoFocus={(event) => {
            if (returnFocusRef?.current) {
              event.preventDefault();
              returnFocusRef.current.focus();
            }
          }}
        >
          <div className="flex items-start justify-between gap-4 border-b border-line px-5 pb-4 pt-5 sm:px-6">
            <div>
              <p className="eyebrow">Recent work</p>
              <Dialog.Title className="mt-2 font-serif text-[28px] leading-none text-ink">
                History
              </Dialog.Title>
              <Dialog.Description className="mt-2.5 text-[13px] leading-5 text-ink-faint">
                Stored in this browser only. The last 20 drafts stay here until you delete
                them or clear browser data.
              </Dialog.Description>
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Close history"
                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-[8px] text-ink-muted transition-colors duration-150 hover:bg-surface-hover hover:text-ink"
              >
                <CloseIcon size={16} />
              </button>
            </Dialog.Close>
          </div>

          <div className="flex-1 overflow-y-auto overscroll-contain">
            {entries.length === 0 ? (
              <div className="px-5 py-10 sm:px-6">
                <p className="font-serif text-[24px] leading-snug text-ink">
                  No drafts saved yet.
                </p>
                <p className="mt-2 max-w-[34ch] text-[14px] leading-[1.6] text-ink-muted">
                  Each draft you generate lands here, so you can bring one back, copy from
                  it, or clear it out.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {entries.map((entry) => {
                  const meta = `${CONTENT_TYPE_LABELS[entry.brief.contentType]} \u00B7 ${TONE_META[entry.brief.tone].label}`;
                  return (
                    <li key={entry.id} className="flex items-stretch gap-1 px-2 sm:px-3">
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmingClear(false);
                          onRestore(entry);
                        }}
                        className="group min-w-0 flex-1 cursor-pointer rounded-xl px-3 py-3.5 text-left transition-colors duration-150 hover:bg-white/[0.04]"
                        aria-label={`Restore draft: ${entry.brief.topic}`}
                      >
                        <span className="flex items-baseline justify-between gap-3">
                          <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink-faint">
                            {meta}
                          </span>
                          <span className="tnum shrink-0 text-[11.5px] text-ink-faint">
                            {formatRelative(entry.createdAt)}
                          </span>
                        </span>
                        <span className="mt-1.5 block break-words text-[15px] font-medium leading-snug text-ink">
                          {entry.brief.topic}
                        </span>
                        <span className="mt-1 block truncate text-[13px] text-ink-faint">
                          {entry.result.titles[0]}
                        </span>
                        <span className="mt-2 inline-block text-[12px] font-medium text-ink-faint transition-colors duration-150 group-hover:text-accent">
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
                        className="my-2 inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center self-start rounded-[8px] text-ink-faint transition-colors duration-150 hover:bg-surface-hover hover:text-danger"
                      >
                        <TrashIcon size={15} />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          <div className="border-t border-line px-5 py-4 sm:px-6">
            {deleted ? (
              <div className="sk-fade flex items-center justify-between gap-3 rounded-[10px] border border-line bg-surface-raised px-3.5 py-2.5">
                <p className="min-w-0 truncate text-[13px] text-ink-muted">
                  Deleted <span className="text-ink">{deleted.entry.brief.topic}</span>
                </p>
                <button
                  type="button"
                  onClick={onUndoDelete}
                  className="inline-flex h-8 shrink-0 cursor-pointer items-center gap-1.5 rounded-[8px] border border-line-strong bg-surface px-2.5 text-[12.5px] font-medium text-ink transition-colors duration-150 hover:bg-surface-hover"
                >
                  <UndoIcon size={14} />
                  Undo
                </button>
              </div>
            ) : entries.length > 0 ? (
              <div className="flex items-center justify-between gap-3">
                <p className="tnum text-[12.5px] text-ink-faint">
                  {entries.length} {entries.length === 1 ? "draft" : "drafts"} saved
                </p>
                {confirmingClear ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConfirmingClear(false)}
                      className="inline-flex h-8 cursor-pointer items-center rounded-[8px] px-2.5 text-[12.5px] font-medium text-ink-muted transition-colors duration-150 hover:text-ink"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onClearAll();
                        setConfirmingClear(false);
                      }}
                      className="inline-flex h-8 cursor-pointer items-center rounded-[8px] border border-[color:var(--danger-line)] bg-[var(--danger-soft)] px-2.5 text-[12.5px] font-medium text-danger transition-colors duration-150 hover:bg-surface-hover"
                    >
                      Yes, clear all
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmingClear(true)}
                    className="inline-flex h-8 cursor-pointer items-center rounded-[8px] px-2.5 text-[12.5px] font-medium text-ink-faint transition-colors duration-150 hover:bg-surface-raised hover:text-ink"
                  >
                    Clear all
                  </button>
                )}
              </div>
            ) : (
              <p className="text-[12.5px] text-ink-faint">Nothing stored yet.</p>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
