import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="overflow-hidden border-t border-line">
      <div className="mx-auto w-full max-w-[1360px] px-6 pt-8 sm:px-10 lg:px-12">
        <div className="grid grid-cols-12 items-center">
          <nav
            aria-label="Legal"
            className="col-span-12 flex items-center gap-6 text-[14px] sm:col-span-6 sm:col-start-7 sm:justify-end"
          >
            <Link href="/privacy" className="nav-link inline-flex h-11 items-center">
              Privacy
            </Link>
            <Link href="/terms" className="nav-link inline-flex h-11 items-center">
              Terms
            </Link>
          </nav>
        </div>

        <p
          aria-hidden="true"
          className="mt-6 -mb-[0.06em] select-none whitespace-nowrap text-[clamp(64px,17vw,220px)] font-semibold leading-[0.8] tracking-[-0.05em]"
          style={{ color: "rgba(231, 241, 244, 0.09)" }}
        >
          StudioKit
        </p>
      </div>
    </footer>
  );
}
