import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRightIcon } from "./icons";

interface LegalShellProps {
  eyebrow: string;
  title: string;
  updated: string;
  children: ReactNode;
}

export function LegalShell({ eyebrow, title, updated, children }: LegalShellProps) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <div className="sticky top-3 z-40 mx-auto w-full max-w-[1180px] px-5 sm:px-8 lg:px-10">
        <header className="glass-bar flex h-14 items-center justify-between rounded-full border border-line pl-4 pr-2 shadow-[0_16px_40px_-24px_rgba(0,0,0,0.9)] sm:pl-5">
          <Link href="/" className="group flex items-center gap-2.5 rounded-full pr-2" aria-label="StudioKit home">
            <span
              aria-hidden
              className="inline-block h-2.5 w-2.5 rounded-[3px] bg-gradient-to-br from-[#ffa07a] to-accent shadow-[0_0_16px_rgba(240,113,74,0.55)] transition-transform duration-150 group-hover:scale-110"
            />
            <span className="font-serif text-[23px] leading-none tracking-[-0.01em] text-ink">StudioKit</span>
          </Link>
          <Link
            href="/"
            className="inline-flex h-10 items-center gap-2 rounded-full border border-line bg-white/[0.04] px-3.5 text-[13.5px] font-medium text-ink-muted transition-colors duration-150 hover:border-line-strong hover:bg-surface-raised hover:text-ink"
          >
            Back to Studio
            <ArrowRightIcon size={14} />
          </Link>
        </header>
      </div>

      <main className="mx-auto w-full max-w-[760px] flex-1 px-5 pb-20 pt-14 sm:px-8 lg:pt-20">
        <p className="eyebrow text-ink-muted">{eyebrow}</p>
        <h1 className="mt-3 font-serif text-[42px] leading-[1.04] tracking-[-0.015em] text-ink sm:text-[52px]">
          {title}
        </h1>
        <p className="mt-4 text-[13px] text-ink-faint">Last updated: {updated}</p>
        <div className="legal-prose mt-10 border-t border-line pt-8">{children}</div>
      </main>

      <footer className="mt-auto border-t border-line">
        <div className="mx-auto flex w-full max-w-[1180px] flex-col gap-3 px-5 py-10 text-[13px] text-ink-faint sm:flex-row sm:items-center sm:justify-end sm:px-8 lg:px-10">
          <nav aria-label="Legal" className="flex items-center gap-5">
            <Link href="/privacy" className="rounded-sm transition-colors duration-150 hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="rounded-sm transition-colors duration-150 hover:text-ink">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
