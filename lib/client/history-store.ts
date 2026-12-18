import { HISTORY_LIMIT, HISTORY_STORAGE_KEY } from "../constants";
import type { BriefInput, IdeaResult } from "../types";
import { createHistoryEntry, loadHistory, saveHistory, type HistoryEntry } from "./history";

export interface DeletedEntry {
  entry: HistoryEntry;
  index: number;
}

const EMPTY: HistoryEntry[] = [];

let cache: HistoryEntry[] | null = null;
const listeners = new Set<() => void>();

function read(): HistoryEntry[] {
  if (cache === null) cache = loadHistory();
  return cache;
}

function emit(): void {
  for (const listener of listeners) listener();
}

function persist(next: HistoryEntry[]): void {
  const trimmed = next.slice(0, HISTORY_LIMIT);
  cache = trimmed;
  saveHistory(trimmed);
  emit();
}

export function getHistorySnapshot(): HistoryEntry[] {
  return read();
}

export function getHistoryServerSnapshot(): HistoryEntry[] {
  return EMPTY;
}

export function subscribeHistory(listener: () => void): () => void {
  listeners.add(listener);

  const onStorage = (event: StorageEvent) => {
    if (event.key === null || event.key === HISTORY_STORAGE_KEY) {
      cache = loadHistory();
      emit();
    }
  };
  if (typeof window !== "undefined") window.addEventListener("storage", onStorage);

  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") window.removeEventListener("storage", onStorage);
  };
}

export function addHistoryEntry(brief: BriefInput, result: IdeaResult): HistoryEntry {
  const entry = createHistoryEntry(brief, result);
  persist([entry, ...read()]);
  return entry;
}

export function removeHistoryEntry(id: string): DeletedEntry | null {
  const current = read();
  const index = current.findIndex((entry) => entry.id === id);
  if (index === -1) return null;
  const removed: DeletedEntry = { entry: current[index], index };
  persist(current.filter((entry) => entry.id !== id));
  return removed;
}

export function insertHistoryEntry(entry: HistoryEntry, index: number): void {
  const next = [...read()];
  next.splice(Math.min(Math.max(index, 0), next.length), 0, entry);
  persist(next);
}

export function clearHistory(): void {
  persist([]);
}
