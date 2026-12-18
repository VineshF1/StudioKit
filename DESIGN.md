# Design System: StudioKit

**Single source of truth for every StudioKit screen and interaction.**

StudioKit turns a song or film brief into YouTube titles, one description, and hashtags. The interface is a quiet work surface: the brief goes in on the left, a publishable draft comes out on the right.

**Direction:** "Brief in. Draft out." One deep teal-black ground, Epilogue type, a single coral action color, 6px corners, and 1px rules. No atmosphere effects, no gradients, no decorative serif italics.

---

## 1. Principles

- The most specific true thing gets the first screen: what StudioKit makes, for whom, and the next step.
- Type and facts carry every section. The hero slate carries a real 2:1 session photo (`public/studio-session.jpg`).
- Headings are left aligned, solid ink, tight tracking, and balanced. More room sits above a heading than below it.
- One accent color. No glows, radial gradients, grain, shimmer, blur, or colored shadows.
- Every control works: form validation, loading, success, error, copy, regenerate, history restore, delete, undo, clear.

---

## 2. Color Tokens

Defined in `app/globals.css`.

| Token | Value | Role |
|---|---|---|
| `--ground` | `#091518` | Page background |
| `--surface` | `#122125` | Workspace panels, drawers, hover fills |
| `--line` | `#2e4145` | 1px borders and dividers |
| `--ink` | `#e7f1f4` | Headlines, primary text |
| `--muted` | `#a5b4b8` | Body copy, labels, metadata, placeholders |
| `--accent` | `#f0714a` | "Open the studio", Generate draft, focus rings |
| `--on-accent` | `#111111` | Text and icons on accent fills |
| `--field` | `#122125` | Input and textarea fill |
| `--on-field` | `#ffffff` | Input text |
| `--danger` | `#f08a78` | Error text and invalid borders |
| `--success` | `#8fc79a` | Copy confirmation and ready status only |
| `--row-hover` | `rgba(231,241,244,0.06)` | Hover fill for rows and list items |

Rules:
- Accent is used only on the hero button, Generate draft, the loading status dot, and focus outlines.
- Muted text meets contrast on ground and surface (8.7:1 on ground).
- No pure black or pure white surfaces.
- Status dots may be circular; every other corner uses the 6px radius.

---

## 3. Typography

**Epilogue** everywhere (weights 400/500/600, loaded with `next/font/google` as a variable font). No second family.

| Role | Size | Weight | Line height | Tracking |
|---|---|---|---|---|
| Hero headline | `clamp(50px, 7.8vw, 112px)` | 600 | 1.02 | -0.03em |
| Section heading | 48px desktop, 34px mobile | 600 | 1.05 | -0.03em |
| Panel heading | 24px | 600 | 1.15 | -0.02em |
| Empty-state heading | 28px | 600 | 1.08 | -0.02em |
| Sample prompt | 19px | 500 | 1.40 | -0.01em |
| Body | 17px | 400 | 1.55 | normal |
| Small / labels / metadata | 14px | 400/500 | 1.55 | normal |

- Hero headline is two balanced lines ("Ideas into" / "stories.") and uses the entering curve once.
- Headlines use `text-wrap: balance`; body copy is capped at 60 to 68 characters per line.
- Numerals in counters, timestamps, character counts, and shorthand are tabular via `.tnum`.
- No uppercase micro-labels, no eyebrow labels, no numbered headings except the three real steps in the hero slate.

---

## 4. Layout

- Max width 1360px. Gutters: 24px mobile, 40px tablet, 48px desktop.
- 12-column grid with 24px column gaps; left aligned throughout.
- Header: 64px, solid ground, 1px bottom rule, sticky at top. Logo mark (two stacked bars: full-width ink over shorter muted) + "StudioKit" left; Workspace anchor and History button right.
- Hero: 12-column grid; copy 7 columns, tilted session slate 5 columns. Stacks below 1024px.
- Workspace intro: heading full width; below it the fact sits in columns 1-3 and the supporting paragraph starts at column 4 with a 60ch cap.
- Workspace: Brief panel 5 columns (sticky on desktop when viewport height allows), Draft panel 7 columns, 32px gap. Single column below 1024px.
- Draft empty state: single stacked flow, all left aligned at the panel edge. Heading, one supporting line capped at 62ch, then the sample prompt and a full-width divided list.
- Panels: 1px `--line` border, 6px radius, `--surface` fill, 24px mobile / 28px desktop padding.
- Footer: top rule, Privacy and Terms links right aligned, giant solid low-opacity wordmark cropped at the bottom edge.

---

## 5. Components

**Header / legal header:** solid bar, 64px, 1px bottom border. Logo is an 18px two-bar mark (18px full-width ink bar over an 11px muted bar, 2px radius) plus the StudioKit wordmark in 20px semibold. History is a secondary button showing the saved count in a tabular number. `app/icon.svg` mirrors the mark in ground/surface/ink/muted tokens; no legacy brown or orange.

**Secondary button (`.btn-secondary`):** 1px line border, transparent fill, 6px radius, 14px medium. Hover fills surface and lightens border only on hover-capable pointers. Active scales to 0.97.

**Primary button (`.btn-primary`):** solid `--accent`, `--on-accent` text, 6px radius, 140ms active scale to 0.97. Used for "Open the studio" and Generate draft. The form button shows the platform shortcut in a bordered key hint.

**Icon button (`.icon-button`):** 44px touch target on mobile, 36px from `sm`, muted icon, hover surface fill, active scale. Delete variant turns danger on hover.

**Fields (`.field`):** 48px input / 112px+ textarea, `--field` fill, 1px line border, 6px radius. Focus shows an accent border and 2px accent outline. Invalid fields use the danger border. Hints, errors, and the `0/300` counter sit below in 14px.

**Content type selector:** Radix RadioGroup, two 44px cells on a ground track with a 6px sliding surface indicator (200ms on the entering curve).

**Tone selector:** five wrapping 44px option buttons using the tag button style. Selected option gets an ink border, ground fill, and ink text. The tone hint updates below.

**Panel status bar:** status dot (muted idle, accent writing, success ready, danger interrupted), "Draft" heading, state caption, bottom rule. No eyebrow labels.

**Empty state:** "Nothing on the page yet." heading, "Fill in the brief on the left and press Generate draft." line below it, then the balanced sample prompt and three sample briefs in one full-width divided list. Rows are full-width buttons with type, title, summary, and arrow; no card grid and no offset columns.

**Loading state:** static skeleton blocks in the six-radius system matching the real structure (meta, actions, titles, description, hashtags). Screen-reader text announces the wait.

**Success state:** meta line (Song/Film, generation topic, tone, time, plus a "Brief changed" marker when the form no longer matches the brief the draft was made from), Copy all and Regenerate buttons. Regenerate re-runs the same brief only while the form still matches it; after an edit it generates fresh from the current brief. Three sections: Titles (rows with character count and copy icon), Description (copy button and 65ch prose), Hashtags (copy all button and copy-on-click chips). No section numbering.

**Error state:** danger-bordered box with alert icon, 24px heading, 17px message, and Retry. A failed regeneration keeps the previous draft visible with an inline alert.

**History drawer:** Radix Dialog, right side, 400px desktop / full width mobile, ground fill, neutral shadow, 220ms in / 160ms out. Plain list rows show type, tone, relative time, topic, first title, and Restore. Trash deletes with a 5-second Undo strip; Clear all uses inline confirmation. Escape closes; focus is trapped and restored.

**Session slate (hero):** slightly tilted (-1.4deg) surface card containing a 2:1 session photo (`public/studio-session.jpg`, CC0 via Openverse/Rawpixel), slate label, "Song or Film", three real numbered steps, and the 3 titles / 1 description / hashtags facts.

---

## 6. Motion

- Entering curve: `cubic-bezier(0.23, 1, 0.32, 1)`.
- Hero enters once on load, staggered: headline (0ms), supporting copy (90ms), actions and slate column (180ms), note (270ms). Each rise is 520ms over 10px; the slate card settles into its tilt over 620ms. Nothing animates on scroll and there are no ambient loops.
- Workspace panels use the same one-shot page-load rise (90ms / 180ms).
- Loading state: skeleton blocks and the accent status dot pulse opacity while writing; the spinner rotates only during a request.
- Button active press: `scale(0.97)` over 140ms.
- Hover changes: 160ms, only inside `@media (hover: hover) and (pointer: fine)`. Sample rows shift their arrow 3px on hover.
- Interface changes (draft states, undo strip, overlay) stay at 200ms or under; drawer opens in 220ms and closes in 160ms.
- Only named properties are transitioned. No `transition: all`, no `ease-in` on UI.
- `prefers-reduced-motion: reduce` keeps opacity fades, converts rise/slate entrances and the drawer to fades, disables smooth scrolling, active scales, and the spinner. Opacity-only loading pulses remain.

---

## 7. Copy & Voice

Plain, specific, calm, human. No hype words, no emoji, no em dashes, no invented claims, reviews, numbers, or clients.

**Exact labels:** Open the studio, Start from a sample, Workspace, History, Brief in. Draft out., Set up the brief, Content type, Topic, Context (optional), Tone, Generate draft, Writing draft, Draft, Standing by, Writing, Ready, Interrupted, Nothing on the page yet., Start from a sample, Titles, Description, Hashtags, Copy all, Regenerate, Retry, Restore, Undo, Clear all, Yes, clear all.

---

## 8. Accessibility & Quality Bar

- All controls are keyboard accessible; Radix RadioGroup and Dialog behavior preserved.
- Visible 2px accent focus outline on every interactive element.
- 44px minimum touch targets on mobile for buttons, links, inputs, and icon actions.
- `aria-live` announces copy confirmations, sample loading, and generation status; `role="alert"` marks errors.
- Verified at 1440px and 390px: no horizontal scroll, no orphaned headline words, no overlapping controls.
- Legal pages share tokens, header, and footer through `LegalShell`.

---

## 9. Functional Contract

Preserved: Song/Film modes, five tones, topic and optional context, validation, three titles, one description, 5 to 8 hashtags, per-item and copy-all actions, regeneration with previous titles, empty/loading/success/error states, localStorage history (max 20) with restore, delete, undo, and clear, server-side provider chain, rate limiting, and response cache.

---

## 10. Filled Facts

- Description (hero): "StudioKit turns a song or film brief into YouTube titles, a description, and hashtags you can publish. One quiet workspace between the idea and the upload."
- Ownable fact (hero note and workspace intro): no sign-up, and the last 20 drafts stay in this browser.
- Named person: none printed. A footer builder attribution was removed at owner request, and no testimonial is printed because no endorsement was supplied.
- Photo: `public/studio-session.jpg`, a real CC0 photograph (hands on a hollow-body electric guitar), cropped to 2:1 with no effects added.
