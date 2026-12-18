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
    <div className="sticky top-3 z-40 mx-auto w-full max-w-[1180px] px-5 sm:px-8 lg:px-10">
      <header className="glass-bar flex h-14 items-center justify-between rounded-full border border-line pl-4 pr-2 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.9)] sm:pl-5">
        <Link
          href="/"
          className="group flex items-center gap-2.5 rounded-full pr-2"
          aria-label="StudioKit home"
        >
          <span
            aria-hidden
            className="inline-block h-2.5 w-2.5 rounded-[3px] bg-gradient-to-br from-[#ffa07a] to-accent shadow-[0_0_16px_rgba(240,113,74,0.55)] transition-transform duration-150 group-hover:scale-110"
          />
          <span className="font-serif text-[23px] leading-none tracking-[-0.01em] text-ink">
            StudioKit
          </span>
          <span className="hidden items-center gap-2.5 pl-1 text-[12px] text-ink-faint md:inline-flex">
            <span aria-hidden className="h-3.5 w-px bg-line-strong" />
            Ideas into stories.
          </span>
        </Link>

        <div className="flex items-center gap-1 sm:gap-1.5">
          <a
            href="#workspace"
            className="hidden h-9 items-center rounded-full px-3.5 text-[13.5px] font-medium text-ink-muted transition-colors duration-150 hover:bg-white/[0.05] hover:text-ink sm:inline-flex"
          >
            Workspace
          </a>
          <button
            ref={historyButtonRef}
            type="button"
            onClick={onOpenHistory}
            className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-full border border-line bg-white/[0.04] px-3.5 text-[13.5px] font-medium text-ink-muted transition-colors duration-150 hover:border-line-strong hover:bg-surface-raised hover:text-ink"
          >
            <ClockIcon size={15} />
            <span>History</span>
            <span
              className="tnum inline-flex h-5 min-w-5 items-center justify-center rounded-full border border-line bg-surface px-1.5 text-[11px] font-medium text-ink-faint"
              aria-label={`${historyCount} saved ${historyCount === 1 ? "entry" : "entries"}`}
            >
              {historyCount}
            </span>
          </button>
        </div>
      </header>
    </div>
  );
}
