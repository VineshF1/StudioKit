import Link from "next/link";
import type { ReactNode } from "react";

interface LegalShellProps {
  title: string;
  updated: string;
  children: ReactNode;
}

export function LegalShell({ title, updated, children }: LegalShellProps) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="sticky top-0 z-40 border-b border-line bg-ground">
        <div className="mx-auto flex h-16 w-full max-w-[1360px] items-center justify-between px-6 sm:px-10 lg:px-12">
          <Link
            href="/"
            className="inline-flex h-11 items-center gap-2.5 text-[20px] font-semibold leading-none tracking-[-0.02em] text-ink"
            aria-label="StudioKit home"
          >
            <span aria-hidden="true" className="inline-block h-2.5 w-2.5 rounded-[2px] bg-ink" />
            StudioKit
          </Link>
          <Link href="/" className="btn-secondary h-11 px-4">
            Back to Studio
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1360px] flex-1 px-6 pb-20 pt-16 sm:px-10 sm:pt-20 lg:px-12 lg:pt-24">
        <div className="max-w-[68ch]">
          <h1 className="text-[clamp(38px,5vw,48px)] font-semibold leading-[1.05] tracking-[-0.03em] text-ink">
            {title}
          </h1>
          <p className="mt-4 text-[14px] leading-[1.55] text-muted">Last updated: {updated}</p>
          <div className="legal-prose mt-10 border-t border-line pt-8">{children}</div>
        </div>
      </main>

      <footer className="mt-auto border-t border-line">
        <div className="mx-auto flex w-full max-w-[1360px] items-center justify-end gap-6 px-6 py-6 text-[14px] sm:px-10 lg:px-12">
          <nav aria-label="Legal" className="flex items-center gap-6">
            <Link href="/privacy" className="nav-link inline-flex h-11 items-center">
              Privacy
            </Link>
            <Link href="/terms" className="nav-link inline-flex h-11 items-center">
              Terms
            </Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
