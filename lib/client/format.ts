import type { IdeaResult } from "../types";

function pad(value: number): string {
  return value < 10 ? `0${value}` : String(value);
}

/** Local clock time, for example 14:02. */
export function formatClock(timestamp: number): string {
  const date = new Date(timestamp);
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatDate(timestamp: number): string {
  const date = new Date(timestamp);
  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  return `${months[date.getMonth()]} ${date.getDate()}`;
}

export function formatRelative(timestamp: number, now: number = Date.now()): string {
  const diff = Math.max(0, now - timestamp);
  const minute = 60_000;
  const hour = 60 * minute;
  const day = 24 * hour;

  if (diff < minute) return "Just now";
  if (diff < hour) {
    const minutes = Math.floor(diff / minute);
    return `${minutes} min ago`;
  }
  if (diff < day) {
    const hours = Math.floor(diff / hour);
    return `${hours} hr ago`;
  }
  if (diff < 2 * day) return "Yesterday";
  return formatDate(timestamp);
}

export function splitParagraphs(description: string): string[] {
  return description
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

export function formatCopyAll(result: IdeaResult): string {
  return [...result.titles, "", result.description.trim(), "", result.hashtags.join(" ")].join("\n");
}

export function pluralize(count: number, singular: string, plural: string): string {
  return count === 1 ? singular : plural;
}
