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
- Quota protection: 6 requests/minute per IP, 10-minute response cache, provider cooldown (in-memory per server instance — see [Production notes](#production-notes))

## Stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Turbopack, Cache Components) |
| UI | React 19, Tailwind CSS 4, Radix Dialog + Radio Group |
| Type | Epilogue (variable sans, display and UI) |
| Validation | Zod on the client request shape, custom validators on model output |
| AI | Google Gemini → Groq → NVIDIA Build fallback chain |
| Tests | Vitest (91 tests) |

## How a draft is produced

1. The browser posts a JSON brief to `POST /api/generate`.
2. The route validates the body (16 KB cap, Zod schema), applies the rate limit, and checks the short-lived response cache.
3. `lib/generate.ts` walks the configured provider chain. Each reply is parsed and validated; a malformed reply gets one repair attempt before the next provider is tried.
4. Providers that report rate limits or timeouts are temporarily demoted so the next request starts with a healthy provider.
5. Only the validated result leaves the server; internal errors are mapped to public error codes.

## Production notes

StudioKit was built as a challenge task for an internship application and runs as a single Next.js process for that purpose. Rate limiting (`lib/rate-limit.ts`), the response cache (`lib/response-cache.ts`), and provider cooldowns (`lib/generate.ts`) live in process memory:

- Limits reset on cold starts and are not shared across serverless instances, so "6 requests per minute per IP" applies per warm instance rather than globally.
- Cached drafts and provider cooldowns are local to each instance; a cache miss simply calls the provider again.

For production traffic, move the rate limiter and response cache to shared storage such as Upstash Redis (available through the Vercel Marketplace). Provider cooldowns can stay in memory because they only affect fallback ordering. Attach hard spend caps to provider API keys regardless of where the limiter runs. The 16 KB body cap is enforced in UTF-8 bytes while streaming (not by character count after reading), and rate limits key on Vercel's platform-set client IP when present, falling back to the last forwarded hop rather than the spoofable first `x-forwarded-for` entry.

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

## Architecture

```mermaid
flowchart TD
  user(["User fills the brief"]) --> form["Song / Film · topic · context · tone"]
  form -->|"POST /api/generate"| route

  subgraph server["Next.js server — app/api/generate/route.ts"]
    route["API route"] --> validate["Validate body<br/>16 KB cap · Zod schema"]
    validate -->|"invalid"| bad["400 · field errors"]
    validate -->|"valid"| limit["Rate limit<br/>6 requests / min per IP<br/>per warm instance"]
    limit -->|"over limit"| limited["429 · Retry-After"]
    limit -->|"ok"| cache{"Fresh brief cached?<br/>10-minute response cache"}
    cache -->|"hit"| result["Validated draft"]
    cache -->|"miss"| chain["Provider chain<br/>lib/generate.ts"]
  end

  subgraph providers["Configured providers"]
    direction LR
    gemini["Gemini"] -.->|"fallback"| groq["Groq"] -.->|"fallback"| nvidia["NVIDIA Build"]
  end
  chain --> providers
  providers -->|"validated reply<br/>or one repair retry"| result

  result -->|"3 titles · 1 description · hashtags"| panel["Draft panel<br/>copy · regenerate"]
  panel --> history["localStorage history<br/>restore · delete · undo · clear"]
```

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
tests/                    91 unit and route tests
```

`DESIGN.md` documents the visual system, tokens, and motion rules.

