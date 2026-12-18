import Link from "next/link";
import type { RefObject } from "react";
import { ClockIcon } from "./icons";

interface SiteHeaderProps {
  historyCount: number;
  onOpenHistory: () => void;
  historyButtonRef?: RefObject<HTMLButtonElement | null>;
}

export function SiteHeader({ historyCount, onOpenHistory, historyButtonRef }: SiteHeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-ground">
      <div className="mx-auto grid h-16 w-full max-w-[1360px] grid-cols-12 items-center px-6 sm:px-10 lg:px-12">
        <div className="col-span-6">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2.5 text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink"
            aria-label="StudioKit home"
          >
            <span aria-hidden="true" className="inline-flex w-[18px] shrink-0 flex-col gap-[3px]">
              <span className="h-[5px] w-full rounded-[2px] bg-ink" />
              <span className="h-[5px] w-[11px] rounded-[2px] bg-muted" />
            </span>
            StudioKit
          </Link>
        </div>

        <nav aria-label="Primary" className="col-span-6 flex items-center justify-end gap-2 sm:gap-4">
          <a href="#workspace" className="nav-link hidden h-11 items-center px-2 text-[15px] sm:inline-flex">
            Workspace
          </a>
          <button
            ref={historyButtonRef}
            type="button"
            onClick={onOpenHistory}
            className="btn-secondary h-11 px-3.5 text-[15px]"
          >
            <ClockIcon size={16} />
            <span>History</span>
            <span
              className="tnum inline-flex h-6 min-w-6 items-center justify-center rounded-[6px] border border-line px-1.5 text-[14px] font-medium text-muted"
              aria-label={`${historyCount} saved ${historyCount === 1 ? "entry" : "entries"}`}
            >
              {historyCount}
            </span>
          </button>
        </nav>
      </div>
    </header>
  );
}
