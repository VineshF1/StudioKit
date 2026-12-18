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

## Project structure

```mermaid
flowchart TD
  subgraph app["app/"]
    page["page.tsx — landing"]
    layout["layout.tsx — fonts, metadata, viewport"]
    api["api/generate/route.ts"]
    legal["privacy/ · terms/"]
  end

  subgraph components["components/"]
    shell["studio-app.tsx — state orchestration"]
    panels["brief-panel · draft-panel · history-sheet"]
    chrome["hero · site-header · site-footer"]
  end

  subgraph lib["lib/"]
    guard["validation · rate-limit · response-cache"]
    core["generate.ts — provider chain, repair, cooldown"]
    providers["providers/ — Gemini, Groq, NVIDIA"]
    client["client/ — history store, copy, samples"]
  end

  page --> shell
  shell --> panels
  shell --> client
  panels -->|"POST brief"| api
  api --> guard
  guard --> core
  core --> providers
  providers -.->|"validated draft"| api
  api -.-> panels
  layout -.-> page
  legal -.-> chrome
  tests["tests/ — 89 unit and route tests"] -.-> core
```

`DESIGN.md` documents the visual system, tokens, and motion rules.

