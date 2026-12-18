"use client";

import { useCallback, useState, useSyncExternalStore } from "react";
import type { BriefInput, IdeaResult } from "../types";
import type { HistoryEntry } from "./history";
import {
  addHistoryEntry,
  clearHistory,
  getHistoryServerSnapshot,
  getHistorySnapshot,
  insertHistoryEntry,
  removeHistoryEntry,
  subscribeHistory,
  type DeletedEntry,
} from "./history-store";

export type { DeletedEntry };

export function useHistory() {
  const entries = useSyncExternalStore(
    subscribeHistory,
    getHistorySnapshot,
    getHistoryServerSnapshot,
  );
  const [deleted, setDeleted] = useState<DeletedEntry | null>(null);

  const add = useCallback((brief: BriefInput, result: IdeaResult): HistoryEntry => {
    const entry = addHistoryEntry(brief, result);
    setDeleted(null);
    return entry;
  }, []);

  const remove = useCallback((id: string): DeletedEntry | null => {
    const removed = removeHistoryEntry(id);
    if (removed) setDeleted(removed);
    return removed;
  }, []);

  const undoRemove = useCallback(() => {
    if (!deleted) return;
    insertHistoryEntry(deleted.entry, deleted.index);
    setDeleted(null);
  }, [deleted]);

  const dismissUndo = useCallback(() => setDeleted(null), []);

  const clear = useCallback(() => {
    clearHistory();
    setDeleted(null);
  }, []);

  return { entries, add, remove, undoRemove, deleted, dismissUndo, clear };
}
