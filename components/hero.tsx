import Image from "next/image";

const STEPS = [
  { number: "01", title: "Write the brief", text: "Song or film, topic, tone, and optional context." },
  { number: "02", title: "Generate the draft", text: "A real model returns structured, validated metadata." },
  { number: "03", title: "Copy and publish", text: "Take a title, a description, and the hashtags." },
];

interface HeroProps {
  onUseSample: () => void;
}

export function Hero({ onUseSample }: HeroProps) {
  return (
    <section aria-labelledby="hero-heading" className="overflow-x-clip border-b border-line">
      <div className="mx-auto grid w-full max-w-[1360px] grid-cols-12 gap-x-6 gap-y-14 px-6 pb-16 pt-12 sm:px-10 sm:pb-20 sm:pt-16 lg:px-12 lg:pb-24 lg:pt-20">
        <div className="col-span-12 flex flex-col justify-center lg:col-span-7">
          <h1
            id="hero-heading"
            className="sk-rise text-balance text-[clamp(50px,7.8vw,112px)] font-semibold leading-[1.02] tracking-[-0.03em] text-ink"
          >
            <span className="block">Ideas into</span>
            <span className="block">stories.</span>
          </h1>

          <p className="sk-rise-1 mt-7 max-w-[46ch] text-[17px] leading-[1.55] text-muted">
            StudioKit turns a song or film brief into YouTube titles, a description, and
            hashtags you can publish. One quiet workspace between the idea and the upload.
          </p>

          <div className="sk-rise-2 mt-9 flex flex-wrap items-center gap-x-7 gap-y-3">
            <a href="#workspace" className="btn-primary h-12 px-6 text-[16px] font-semibold">
              Open the studio
            </a>
            <button
              type="button"
              onClick={onUseSample}
              className="link-underline inline-flex h-11 cursor-pointer items-center text-[16px] font-medium"
            >
              Start from a sample
            </button>
          </div>

          <p className="sk-rise-3 mt-5 text-[14px] leading-[1.55] text-muted">
            No sign-up. Your last 20 drafts stay in this browser.
          </p>
        </div>

        <div className="sk-rise-2 col-span-12 self-center px-2 sm:px-4 lg:col-span-5 lg:px-0">
          <div className="slate-tilt slate-enter rounded-[6px] border border-line bg-surface p-4 sm:p-5">
            <Image
              src="/studio-session.jpg"
              alt="Hands playing a sunburst hollow-body electric guitar during a studio session."
              width={1024}
              height={512}
              sizes="(max-width: 1023px) 90vw, 480px"
              className="aspect-[2/1] w-full rounded-[6px] border border-line object-cover"
              priority
            />

            <div className="mt-4 flex items-center justify-between gap-4 text-[14px] leading-[1.55] text-muted">
              <span>Session slate</span>
              <span className="inline-flex items-center gap-2">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-success" />
                Studio open
              </span>
            </div>

            <div className="mt-4 border-b border-line pb-4">
              <p className="text-[32px] font-semibold leading-[1.02] tracking-[-0.03em] text-ink sm:text-[36px]">
                Song or Film
              </p>
            </div>

            <ol>
              {STEPS.map((step) => (
                <li key={step.number} className="flex items-start gap-4 border-b border-line py-3.5">
                  <span className="tnum pt-0.5 text-[14px] font-medium leading-[1.55] text-muted">
                    {step.number}
                  </span>
                  <div className="min-w-0">
                    <p className="text-[17px] font-medium leading-[1.35] text-ink">{step.title}</p>
                    <p className="mt-0.5 text-[14px] leading-[1.55] text-muted">{step.text}</p>
                  </div>
                </li>
              ))}
            </ol>

            <div className="mt-4 grid grid-cols-3 gap-2 text-[14px] leading-[1.55] text-muted">
              <span>3 titles</span>
              <span>1 description</span>
              <span>hashtags</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
