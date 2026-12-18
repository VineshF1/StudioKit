# StudioKit

Turn a song or film brief into publish-ready YouTube copy: three distinct titles, one description, and a set of hashtags. Built with Next.js, React, and a real AI provider chain.

![StudioKit hero](docs/preview.jpg)

## What it does

You describe the release — content type, topic, optional context, and a tone — and StudioKit returns a validated draft:

- **3 titles**, each a different angle on the same idea
- **1 description**, ready to paste into YouTube
- **5–8 hashtags**, deduplicated and length-checked

Drafts can be copied individually or all at once, regenerated (previous titles are passed back so the model does not repeat itself), and restored later from local history.

## Features

- Song / Film modes with five tones: Cinematic, Catchy, Professional, Emotional, Minimal
- Copy per item, copy all, regenerate, and clear error handling
- History in `localStorage` (20 entries) with restore, delete, undo, and clear
- Empty, loading (skeleton), success, and error states designed, not defaulted
- Responsive from 375px to 1440px, keyboard accessible, respects `prefers-reduced-motion`
- Server-side generation: API keys never reach the browser
- Quota protection: 6 requests/minute per IP, 10-minute response cache, provider cooldown

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, Cache Components) |
| UI | React 19, Tailwind CSS 4, Radix Dialog + Radio Group |
| Type | Instrument Serif (display) + Instrument Sans (UI) |
| Validation | Zod on the client request shape, custom validators on model output |
| AI | Google Gemini → Groq → NVIDIA Build fallback chain |
| Tests | Vitest (89 tests) |

## How a draft is produced

1. The browser posts a JSON brief to `POST /api/generate`.
2. The route validates the body (16 KB cap, Zod schema), applies the rate limit, and checks the short-lived response cache.
3. `lib/generate.ts` walks the configured provider chain. Each reply is parsed and validated; a malformed reply gets one repair attempt before the next provider is tried.
4. Providers that report rate limits or timeouts are temporarily demoted so the next request starts with a healthy provider.
5. Only the validated result leaves the server; internal errors are mapped to public error codes.

## Getting started

Requires Node 20.9 or newer.

```bash
npm install
cp .env.example .env   # then add at least one provider key
npm run dev
```

Open http://localhost:3000.

### Environment variables

| Variable | Required | Notes |
| --- | --- | --- |
| `GEMINI_API_KEY` | one of the three | https://aistudio.google.com/apikey |
| `GROQ_API_KEY` | one of the three | https://console.groq.com/keys |
| `NVIDIA_API_KEY` | one of the three | https://build.nvidia.com |
| `AI_PROVIDER` | optional | `gemini`, `groq`, or `nvidia`. Defaults to the first configured key. |
| `GEMINI_MODEL` / `GROQ_MODEL` / `NVIDIA_MODEL` | optional | Override the defaults in `lib/providers/index.ts`. |

Every other configured key is used as a fallback, so a single key is enough to run and three keys make it resilient.

## Scripts

```bash
npm run dev        # development server
npm run build      # production build
npm start          # serve the production build
npm run lint       # ESLint
npm run typecheck  # tsc --noEmit
npm test           # Vitest
```

## Deploy to Vercel

1. Push this repository to GitHub.
2. In Vercel, **Add New → Project** and import the repository. The Next.js preset is detected automatically; no build settings need to change.
3. Under **Environment Variables**, add `GEMINI_API_KEY`, `GROQ_API_KEY`, and/or `NVIDIA_API_KEY` for Production, Preview, and Development.
4. Deploy. The `/api/generate` route runs on the Node.js runtime with a 60-second max duration.

Or from the CLI:

```bash
npm i -g vercel
vercel            # link and create a preview deployment
vercel --prod     # promote to production
vercel env add GEMINI_API_KEY production
```

Notes for serverless:

- The rate limiter and response cache live in process memory, so each serverless instance keeps its own window. That is fine for a demo; a shared store (Upstash Redis, Vercel KV) is the upgrade path for real traffic.
- Keys are read at request time on the server only. Do not prefix them with `NEXT_PUBLIC_`.

## Project structure

```text
app/
  api/generate/route.ts   request validation, rate limit, cache, provider call
  layout.tsx              fonts, metadata, viewport
  page.tsx                landing page
  privacy/, terms/        legal pages
components/               hero, brief form, draft panel, history drawer, shell
lib/
  generate.ts             provider chain, repair, cooldown
  providers/              Gemini and OpenAI-compatible adapters
  output.ts               model output parsing and validation
  validation.ts           request schema
  rate-limit.ts           sliding-window limiter
  response-cache.ts       short-lived duplicate cache
  client/                 history store, copy hook, samples, formatting
tests/                    89 unit and route tests
```

`DESIGN.md` documents the visual system, tokens, and motion rules.

## License

Not licensed for reuse; this repository is a personal portfolio project.
