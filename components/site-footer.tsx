import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="relative mt-auto overflow-hidden border-t border-line bg-[linear-gradient(180deg,transparent,rgba(240,113,74,0.04))]">
      <div className="mx-auto w-full max-w-[1180px] px-5 pt-10 sm:px-8 lg:px-10">
        <div className="flex items-center justify-start sm:justify-end">
          <nav aria-label="Legal" className="flex items-center gap-5 text-[13px] text-ink-faint">
            <Link href="/privacy" className="rounded-sm transition-colors duration-150 hover:text-ink">
              Privacy
            </Link>
            <Link href="/terms" className="rounded-sm transition-colors duration-150 hover:text-ink">
              Terms
            </Link>
          </nav>
        </div>

        <p
          aria-hidden="true"
          className="mt-10 -mb-[0.16em] block select-none bg-gradient-to-b from-ink/[0.11] to-ink/[0.01] bg-clip-text font-serif text-[22vw] leading-[0.8] tracking-[-0.04em] text-transparent lg:text-[224px]"
        >
          StudioKit
        </p>
      </div>
    </footer>
  );
}
