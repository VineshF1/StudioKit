import { ArrowDownIcon } from "./icons";

const STEPS = [
  { number: "01", title: "Write the brief", text: "Song or film, topic, tone, and optional context." },
  { number: "02", title: "Generate the draft", text: "A real model returns structured, validated metadata." },
  { number: "03", title: "Copy and publish", text: "Take a title, a description, and the hashtags." },
];

const SPECS = [
  { number: "01", title: "Brief in", text: "Song or film, five tones, optional context." },
  { number: "02", title: "Draft out", text: "Three titles, one description, relevant hashtags." },
  { number: "03", title: "Yours to shape", text: "Copy any line, regenerate, revisit recent work." },
];

interface HeroProps {
  onUseSample: () => void;
}

export function Hero({ onUseSample }: HeroProps) {
  return (
    <section className="hero-stage relative mx-3 mt-4 rounded-[28px] border border-line sm:mx-5">
      <div className="hero-glow" aria-hidden="true" />
      <div className="hero-beam" aria-hidden="true" />
      <div className="grain" aria-hidden="true" />

      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-6 top-8 hidden h-4 w-4 border-l border-t border-ink/20 sm:block lg:left-10"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-6 top-8 hidden h-4 w-4 border-r border-t border-ink/20 sm:block lg:right-10"
      />

      <div className="relative z-10 mx-auto w-full max-w-[1180px] px-6 pt-14 sm:px-10 lg:px-12 lg:pt-20">
        <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-7">
            <p className="sk-rise inline-flex items-center gap-2.5 rounded-full border border-line bg-white/[0.03] px-3.5 py-1.5 text-[12px] font-medium text-ink-muted">
              <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                <span className="sk-ping absolute inline-flex h-full w-full rounded-full bg-accent" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
              </span>
              AI creative workspace for music and film
            </p>

            <h1 className="sk-rise-1 mt-7 font-serif text-[54px] leading-[0.9] tracking-[-0.025em] text-ink sm:text-[80px] lg:text-[98px] xl:text-[110px]">
              Ideas into
              <br />
              <em className="text-gradient-ember hero-shimmer pr-3 italic">stories.</em>
            </h1>

            <p className="sk-rise-2 mt-7 max-w-[46ch] text-[16px] leading-[1.7] text-ink-muted sm:text-[17px]">
              StudioKit turns a song or film brief into YouTube titles, a description, and
              hashtags you can publish. One quiet workspace between the idea and the upload.
            </p>

            <div className="sk-rise-3 mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <a
                href="#workspace"
                className="btn-primary inline-flex h-12 cursor-pointer items-center justify-center gap-2 rounded-xl px-6 text-[15px] font-semibold text-accent-ink transition-[transform,filter] duration-150 hover:-translate-y-px active:translate-y-px"
              >
                Open the studio
                <ArrowDownIcon size={16} />
              </a>
              <button
                type="button"
                onClick={onUseSample}
                className="inline-flex h-12 cursor-pointer items-center justify-center rounded-xl border border-line bg-white/[0.03] px-5 text-[15px] font-medium text-ink transition-colors duration-150 hover:border-line-strong hover:bg-surface-raised"
              >
                Start from a sample
              </button>
            </div>

            <p className="sk-rise-3 mt-4 text-[12.5px] text-ink-faint">
              No sign-up. Your history stays in this browser.
            </p>
          </div>

          <div className="sk-rise-2 lg:col-span-5">
            <div className="sk-float">
              <div className="slate-card p-6 sm:p-7 lg:rotate-[1.5deg]">
              <div className="flex items-center justify-between gap-4">
                <span className="eyebrow text-ink-muted">Session slate</span>
                <span className="inline-flex items-center gap-2 text-[11.5px] font-medium text-ink-muted">
                  <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                    <span className="sk-ping absolute inline-flex h-full w-full rounded-full bg-accent" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-accent" />
                  </span>
                  Studio open
                </span>
              </div>

              <div className="mt-5 flex items-baseline justify-between gap-3 border-b border-line pb-4">
                <span className="font-serif text-[32px] leading-none text-ink sm:text-[36px]">
                  Song <span className="font-serif text-[22px] italic text-ink-faint">or</span> Film
                </span>
                <span className="tnum shrink-0 text-[12px] text-ink-faint">Take 01</span>
              </div>

              <ol className="mt-1">
                {STEPS.map((step) => (
                  <li
                    key={step.number}
                    className="flex items-start gap-4 border-b border-line py-3.5 last:border-b-0"
                  >
                    <span className="tnum mt-0.5 text-[11.5px] font-semibold text-accent">
                      {step.number}
                    </span>
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium leading-snug text-ink">{step.title}</p>
                      <p className="mt-0.5 text-[13px] leading-[1.5] text-ink-faint">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>

                <div className="mt-4 flex flex-wrap gap-2">
                  {["3 titles", "1 description", "hashtags"].map((chip) => (
                    <span
                      key={chip}
                      className="inline-flex h-7 items-center rounded-full border border-line bg-white/[0.03] px-3 text-[12px] font-medium text-ink-muted"
                    >
                      {chip}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>

        <ul className="mt-14 grid grid-cols-1 border-t border-line sm:mt-16 sm:grid-cols-3 sm:divide-x sm:divide-line lg:mt-20">
          {SPECS.map((spec, index) => (
            <li
              key={spec.number}
              className={`py-5 sm:px-6 ${index === 0 ? "sm:pl-0" : ""} ${
                index === SPECS.length - 1 ? "sm:pr-0" : ""
              }`}
            >
              <div className="flex items-baseline gap-3">
                <span className="tnum text-[11.5px] font-semibold text-accent">{spec.number}</span>
                <span className="font-serif text-[21px] leading-none text-ink">{spec.title}</span>
              </div>
              <p className="mt-2 text-[13.5px] leading-[1.55] text-ink-faint">{spec.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
