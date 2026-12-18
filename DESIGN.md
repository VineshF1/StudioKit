# Design System: StudioKit

**Single source of truth for every StudioKit screen and interaction.**

StudioKit is an AI creative workspace for music and film creators. This document defines the visual identity, layout, components, interaction behavior, responsive rules, and quality standards.

**Direction:** Creative SaaS meets cinematic studio. A memorable, atmospheric landing experience paired with a precise, Linear-style generator workspace.

**Inspiration library (studied, not copied):**
- Rejouice: oversized display type, edge-aligned micro text, extreme scale contrast, giant wordmark sign-off.
- Linear: framed product windows, restrained hierarchy, near-black surfaces, clean pill actions.
- Raycast: floating glass pill navigation, refined controls, keyboard-first details, textured accent light.
- Obys: numbered editorial index, rules and tabular captions.
- Runway: inset rounded cinematic frame, full-bleed atmosphere, quiet white type over imagery.
- Suno: creative-tool composer feel, suggestion chips, glowing gradient primary action.
- Framer / ElevenLabs / Unseen: product storytelling, clear capability presentation, minimal marks.

The result must feel like one original product, not eight sites stitched together.

---

## 1. Visual Theme & Atmosphere

**Mood:** A warm-dark post-production studio at night, lit by a projector. Cinematic depth on the landing stage, calm precision in the workspace.

**Scores:**
- Density: workspace 5/10, landing 3/10.
- Variance: asymmetric editorial hero; 5/7 workspace split.
- Motion: 4/10, purposeful only.

**Metaphor:** Brief in, draft out. The left panel is the call sheet; the right panel is the draft log.

**Signature moves:**
- Inset rounded hero stage with layered ember, gold, and cool cine light, a soft diagonal beam, and film grain.
- Giant Instrument Serif headline with one italic gradient phrase: "Ideas into stories."
- A tilted "session slate" card that explains the three-step flow.
- Floating glass pill header.
- Workspace panels styled like product windows with hairline top gradients and live status dots.
- Giant gradient serif wordmark cropped at the footer edge.

---

## 2. Color Palette & Roles

Dark, rich, atmospheric. Gradients and subtle glows are allowed where they add depth; controls stay restrained.

| Token | Value | Role |
|---|---|---|
| Canvas | `#0B0A09` | Page background |
| Canvas Soft | `#12100E` | Gradient base |
| Surface | `#141210` | Panels, drawer |
| Surface Raised | `#1C1916` | Inputs, chips, secondary buttons |
| Surface Hover | `#27231F` | Hover states |
| Line | `rgba(246,241,231,0.09)` | Borders, dividers |
| Line Strong | `rgba(246,241,231,0.22)` | Hover borders |
| Ink | `#F6F1E7` | Primary text |
| Ink Muted | `#BEB5A7` | Body copy |
| Ink Faint | `#918779` | Labels, metadata, placeholders |
| Accent (Ember) | `#F0714A` | Primary actions, active states, indices |
| Accent Hover | `#FF8760` | Primary hover |
| Accent Ink | `#1A0D08` | Text on ember fill |
| Gold | `#E9B872` | Hero gradient only |
| Cine | `#6FA8A0` | Hero atmosphere only |
| Danger | `#F08A78` | Errors and validation |
| Success | `#8FC79A` | Copied confirmation only |

**Rules:**
- Ember remains the only action accent. Gold and cine appear only in atmospheric gradients.
- Never pure black or pure white.
- Success only confirms successful actions; danger only reports errors.
- Body text uses Ink Muted, not accent colors.
- Verify contrast on rendered colors before shipping.

---

## 3. Typography

**Display: Instrument Serif (400).** Italic reserved for accent phrases ("stories.", "Draft out.") and the slate's "or". Hero: 54px mobile → 80px sm → 98px lg → 110px xl, leading 0.9, tracking -0.025em. Section headings: 36–44px. Panel headings: 28–30px. Slate title: 32–36px.

**UI/body: Instrument Sans variable.** Body 15–17px / 1.6–1.7. Labels 13px medium. Eyebrow 11.5px uppercase, 0.14em tracking, semibold. Buttons 15px semibold. Inputs 16px on mobile.

**Numerals:** tabular (`tnum`) for counters, indices, timestamps, metadata.

No Inter, Geist, Space Grotesk, or additional font families.

---

## 4. Layout & Spacing

- Max content width: 1180px. Gutters: 20px mobile, 32px tablet, 40px desktop.
- Header: floating pill, height 56px, sticky at top 12px, radius full, glass blur, 1px Line border.
- Hero: inset rounded frame (`28px` radius, `12px` side margin mobile, `20px` ≥640px) with generous padding (56–80px top).
- Hero grid: 12 columns; headline 7 columns, slate card 5 columns; stacks below 1024px.
- Spec strip: three columns under the hero, separated by rules.
- Workspace: section header row, then 12-column grid; brief 5 columns (sticky at top 88px on ≥1024px and ≥800px height), draft 7 columns, 24px gap. Single column below 1024px.
- Panels: radius 20px, padding 24px mobile / 28px desktop, gradient surface, hairline top highlight.
- Footer: rule top, copy and links, giant cropped serif wordmark below.

---

## 5. Components

**Content type selector:** Radix RadioGroup, two equal cells, 44px height, custom music/film icons, dark track, raised active cell.

**Tone selector:** Radix RadioGroup, five wrapping pills (36px, radius full). Active: ember border, ember-tinted fill, soft ember glow. Hint line updates below (13px Ink Faint, min-height 20px).

**Inputs:** raised fill, 1px Line border, 12px radius, 14px padding. Focus: ember border + 3px ember ring. Inline validation with `aria-describedby`, danger color. Context textarea min-height 96px, resize-y, `0/300` counter.

**Primary button:** full width, 48px, radius 12px, ember gradient, inner highlight, ember glow shadow, Accent Ink text, hover lift 1px, active press. Shortcut pill (`Ctrl+↵` / `⌘+↵`). Loading: spinner + "Writing draft", disabled.

**Secondary buttons:** 36–40px, radius 10px, translucent white fill, Line border, hover Surface Hover.

**Icon buttons:** 32px, radius 8px, Ink Faint, hover raised. Copy feedback: check icon, success color, 1.6s, `aria-live="polite"`.

**Icons:** custom inline SVG only (copy, check, refresh, trash, clock, arrow-right, arrow-down, close, undo, alert, spinner, music, film). 1.5px stroke, rounded caps. No Lucide or emoji.

**Draft panel window bar:** status dot (muted idle, pulsing ember writing, success ready, danger interrupted), "Draft" label, state caption, bottom rule.

**Empty state:** "Draft 00", serif heading, guidance, three sample brief cards (hover ember border, slight lift).

**Loading:** skeleton matching real structure (meta, 3 titles, 4 lines, 6 chips), 1.4s pulse. No fake text or progress.

**Success:** meta chips (content type, tone, time), Copy all and Regenerate; sections 01 Titles, 02 Description, 03 Hashtags; title rows hover highlight; hashtag chips copy on click.

**Error:** compact danger-bordered banner with title, explanation, Retry. Previous draft stays visible if present.

**History drawer:** Radix Dialog, right side, 400px desktop / full mobile, gradient surface, blurred overlay. Rows show type · tone, relative time, topic, first title, Restore. Trash deletes with 5s Undo strip. Clear all requires inline confirm. Escape closes; focus trapped and restored.

**Session slate card (landing):** tilted glass card with "Song or Film", three numbered steps, and output chips. Explains the product; contains no fake generated output.

---

## 6. Motion

- Entrances: 520ms rise (10px) + fade, staggered 90ms (`.sk-rise`, `-1`, `-2`, `-3`).
- Hero light drift: 18s alternate, subtle, decorative only.
- Hover/press: 150ms; drawer 220ms; copy feedback 240ms.
- Easing: `cubic-bezier(0.2, 0, 0, 1)`; drawer/rise `cubic-bezier(0.16, 1, 0.3, 1)`.
- No letter-by-letter reveals, no parallax, no fake streaming, no fake progress.
- `prefers-reduced-motion`: removes transforms and animations, keeps instant state changes.

---

## 7. Copy & Voice

Plain, specific, calm, human. No hype words (unlock, elevate, supercharge, seamless, unleash), no emoji, no em/en dashes, no "not just X, it is Y".

**Exact labels:** Content type, Topic, Context (optional), Tone, Generate draft, Copy all, Regenerate, History, Restore, Undo, Clear all, Writing draft.

**Footer:** legal links (Privacy, Terms) and the giant cropped wordmark. No tagline sentence.

---

## 8. Accessibility & Quality Bar

- All controls keyboard accessible; Radix RadioGroup and Dialog behavior preserved.
- Visible ember focus ring on every interactive element.
- `aria-live` for copy confirmations and async status; `role="alert"` for errors.
- Touch targets ≥40px (history trigger 40px, inputs 48px+, pills 36px+).
- Responsive checks at 375, 768, 1024, 1280, 1440: no horizontal scroll, no clipped text, no overlapping controls, sticky brief never traps content.
- Legal pages share tokens, pill header, and footer; they remain readable and consistent.

---

## 9. Functional Contract (unchanged)

Preserved exactly: Song/Film selection, topic, optional context, five tones, three titles, one description, hashtags, per-item and copy-all actions, regeneration, empty/loading/success/error states, localStorage history (max 20) with restore, delete, undo, clear, responsive support, and secure server-side AI integration. Backend logic is not altered by visual changes.

---

## 10. Implementation Notes

- Tokens live in `app/globals.css`; Tailwind theme colors map to them.
- Shared classes: `.hero-stage`, `.hero-beam`, `.grain`, `.panel`, `.slate-card`, `.glass-bar`, `.btn-primary`, `.text-gradient-ember`, `.eyebrow`, `.tnum`, `.sk-rise*`.
- No external imagery or icon libraries; atmosphere is CSS gradients, grain SVG, and custom SVG marks.
- Do not present mock data as real output. Every visible control must work.
