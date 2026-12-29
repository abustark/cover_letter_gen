# UI Design Language — Editorial Stationery × Liquid Glass

A portable, self-contained design specification capturing the exact visual system, optical glass recipes, typography, layout rules, and microcopy standards used in **CoverCraft Studio**. Drop this file into any new web project (React, Next.js, Vue, Svelte, or plain HTML/CSS) to reproduce, adapt, or upgrade the same tactile glass-and-editorial aesthetic.

---

## 1. Design Philosophy

**Editorial Stationery × iOS 26/27 Liquid Glass**

1. **Tactile Restraint, Zero Neon Clutter:** Avoid saturated purple/cyan gradients, glowing borders, or busy pill walls. Build visual hierarchy from warm paper surfaces (light), smoked obsidian glass (dark), hairline borders, typographic contrast, and disciplined spacing.
2. **Real Translucency Over Fake Frosted Cards:** Glass only reads as glass when **rich ambient depth sits behind it** and **surfaces stay genuinely translucent** (`0.26–0.46` alpha light / `0.28–0.40` alpha dark). Never stack opaque cards behind a header and wonder why blur looks invisible.
3. **One Glass Layer Per Plane:** Never nest a `backdrop-filter` element inside another `backdrop-filter` element (unless decoupled as a sibling layer). Nested backdrop roots break real page refraction.
4. **Precision Hybrid Microcopy:** Primary headings and controls use plain, human task language. Accurate technical credibility sits quietly in secondary kickers, small monospace badges, and footer pills.

---

## 2. Color System & Theme Tokens

Pair warm alabaster (`#faf9f5`) in light mode with deep charcoal obsidian (`#0e1014`) in dark mode, accented by antique bronze (primary) and mineral sage (secondary).

```css
@theme {
  /* Typography */
  --font-sans: "Instrument Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --font-serif: "Source Serif 4", Georgia, Cambria, "Times New Roman", serif;
  --font-display: "Playfair Display", Georgia, serif;

  /* Primary accent — warm bronze / cognac / saddle leather */
  --color-accent-50: #fdfbf7;
  --color-accent-100: #f7f2e7;
  --color-accent-200: #ede2cb;
  --color-accent-300: #dfcaa4;
  --color-accent-400: #cfae77;
  --color-accent-500: #bc9250;
  --color-accent-600: #a4783e;
  --color-accent-700: #875d33;
  --color-accent-800: #6e4b2d;
  --color-accent-900: #5a3e27;
  --color-accent-950: #322013;

  /* Secondary accent — calm sage / forest mineral */
  --color-accent2-50: #f4f8f5;
  --color-accent2-100: #e4efe7;
  --color-accent2-200: #cbdfd0;
  --color-accent2-300: #a5c8ae;
  --color-accent2-400: #78a984;
  --color-accent2-500: #548c62;
  --color-accent2-600: #41714d;
  --color-accent2-700: #355a3f;
  --color-accent2-800: #2c4834;
  --color-accent2-900: #263d2d;
  --color-accent2-950: #122117;

  /* Neutral surfaces */
  --color-surface: #ffffff;
  --color-surface-subtle: #faf9f5;
  --color-surface-muted: #f3f2ed;

  /* Concentric curves */
  --radius-outer: 1.5rem;   /* 24px */
  --radius-inner: 1.125rem; /* 18px */

  /* Comfortable reading measure */
  --container-doc: 65ch;
}
```

| Role | Light Mode | Dark Mode |
|---|---|---|
| Base Canvas | `#faf9f5` (warm alabaster) | `#0e1014` (obsidian charcoal) |
| Primary Ink | `stone-900` (`#1c1917`) | `stone-50` (`#fafaf9`) |
| Secondary Ink | `stone-600` (`#57534e`) | `stone-400` (`#a8a29e`) |
| Paper Sheet Surface | `#fffdfa` + subtle grain | `stone-900` (`#1c1917`) |
| Selection Highlight | `#e8dfcf` / `#1c1917` | `#443c33` / `#fafaf9` |
| Active/Input Accent | `amber-600` / `accent-700` | `amber-400` / `accent-400` |
| Success/Verified | `emerald-700` (`emerald-500/12`) | `emerald-300` (`emerald-400/12`) |
| Metadata/Storage | `sky-700` (`sky-500/10`) | `sky-300` (`sky-500/25`) |

---

## 3. Typography Stack & Hierarchy

Load via Google Fonts: `Instrument Sans` (400–700), `Playfair Display` (400, 600, 700), and `Source Serif 4` (400–600, italic 400).

| Role | Family | Weight / Tracking | Notes |
|---|---|---|---|
| **UI & Controls** | `Instrument Sans` | 500–700 / `-0.01em` to `-0.025em` | Buttons, inputs, nav, cards, helper copy |
| **Hero / Display Accents** | `Playfair Display` | 400 italic / 700 | Emphasized hero words, monogram, document titles |
| **Long-Form Reading** | `Source Serif 4` | 400 / `leading-8 sm:leading-9` | Document previews, max `65ch` measure |
| **Kickers & Badges** | System monospace | 600–700 / `0.08em–0.12em` uppercase | `9.5px–11px` tags (`ATS Match`, `IndexedDB`, `Step 01`) |
| **Numbers & Metrics** | Any + `tabular-nums` | 600–800 | Always use `tabular-nums` for counts, percentages, timers, and progress |

---

## 4. Core Liquid Glass Optical CSS Recipe

Always place glass classes inside **`@layer components`** (never `@layer utilities`) so Tailwind utility classes like `border-amber-500/40` or `shadow-2xl` override cleanly without specificity fights.

### 4.1 Fixed Luminous Ambient Canvas
Render as a sibling fixed div (`<div aria-hidden="true" className="ambient-canvas fixed inset-0 -z-10 pointer-events-none" />`). Never use `background-attachment: fixed` — it breaks on iOS WebKit.

```css
@layer components {
  .ambient-canvas {
    background-color: var(--color-surface-subtle);
    background-image:
      radial-gradient(rgba(135, 93, 51, 0.055) 1px, transparent 1px),
      radial-gradient(640px 420px at 14% 4%, rgba(188, 146, 80, 0.22), transparent 68%),
      radial-gradient(580px 400px at 88% 10%, rgba(84, 140, 98, 0.17), transparent 64%),
      radial-gradient(620px 480px at 52% 48%, rgba(207, 174, 119, 0.14), transparent 70%),
      radial-gradient(520px 380px at 18% 88%, rgba(120, 169, 132, 0.16), transparent 66%),
      radial-gradient(540px 400px at 86% 84%, rgba(99, 125, 168, 0.13), transparent 66%);
    background-size: 24px 24px, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%;
  }
  .dark .ambient-canvas {
    background-color: #0e1014;
    background-image:
      radial-gradient(rgba(255, 255, 255, 0.045) 1px, transparent 1px),
      radial-gradient(680px 440px at 15% 2%, rgba(207, 174, 119, 0.24), transparent 66%),
      radial-gradient(600px 400px at 88% 10%, rgba(84, 140, 98, 0.20), transparent 62%),
      radial-gradient(640px 480px at 52% 46%, rgba(99, 125, 168, 0.16), transparent 68%),
      radial-gradient(540px 380px at 14% 90%, rgba(188, 146, 80, 0.16), transparent 66%),
      radial-gradient(560px 420px at 88% 86%, rgba(84, 140, 98, 0.14), transparent 64%);
    background-size: 24px 24px, 100% 100%, 100% 100%, 100% 100%, 100% 100%, 100% 100%;
  }
```

### 4.2 Two-Tier Progressive Scroll-Edge Header Blur Veil
Modeled on iOS `scrollEdgeEffect` — sits behind a `fixed top-0` header pill and smoothly dissolves scrolling content toward the top edge with zero hard bottom cutoff.

```css
  .header-blur-veil {
    position: fixed;
    inset-inline: 0;
    top: 0;
    height: calc(env(safe-area-inset-top, 0px) + 6.5rem);
    pointer-events: none;
    z-index: 40;
    opacity: 0.72;
    transition: opacity 280ms cubic-bezier(0.22, 1, 0.36, 1);
  }
  .header-blur-veil[data-scrolled="true"] { opacity: 1; }
  .header-blur-step-1,
  .header-blur-step-2,
  .header-blur-tint {
    position: absolute;
    inset: 0;
    pointer-events: none;
  }
  .header-blur-step-1 {
    -webkit-backdrop-filter: blur(22px) saturate(1.85);
    backdrop-filter: blur(22px) saturate(1.85);
    -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 34%, transparent 78%);
    mask-image: linear-gradient(to bottom, #000 0%, #000 34%, transparent 78%);
  }
  .header-blur-step-2 {
    -webkit-backdrop-filter: blur(9px) saturate(1.45);
    backdrop-filter: blur(9px) saturate(1.45);
    -webkit-mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.85) 0%, #000 18%, rgba(0, 0, 0, 0.52) 54%, transparent 96%);
    mask-image: linear-gradient(to bottom, rgba(0, 0, 0, 0.85) 0%, #000 18%, rgba(0, 0, 0, 0.52) 54%, transparent 96%);
  }
  .header-blur-tint {
    background: linear-gradient(to bottom, rgba(250, 249, 245, 0.62) 0%, rgba(250, 249, 245, 0.24) 48%, rgba(250, 249, 245, 0) 100%);
  }
  .dark .header-blur-tint {
    background: linear-gradient(to bottom, rgba(14, 16, 20, 0.68) 0%, rgba(14, 16, 20, 0.28) 48%, rgba(14, 16, 20, 0) 100%);
  }
```

### 4.3 Primary Glass Surface (`.liquid-glass`), Specular Conic Rim & Caustic Sheen
Key optical ingredients:
1. **Centered top-edge gleam:** `radial-gradient(58% 2px at 50% 0%, ...)` creates the crisp curved overhead highlight.
2. **Smoked Obsidian dark mode:** `brightness(0.92) contrast(1.08) saturate(2.0)` makes blurred colors behind dark glass pop instead of turning muddy gray.
3. **Directional `conic-gradient` `::before` ring:** Masked with `mask-composite: exclude` (`-webkit-mask-composite: xor`) so light catches opposite corners of rounded pills and dialogs.
4. **Bottom caustic wash (`::after`):** Subtle internal upward bounce glow.
5. **Scroll-reactive frost (`[data-scrolled="true"]`):** Slightly increases opacity and shadow depth once `window.scrollY > 8`.
6. **Micro-ring instead of `border`:** Uses `box-shadow: 0 0 0 0.5px ...` so Tailwind `border-*` utility colors still work when explicitly applied.

```css
  .liquid-glass {
    position: relative;
    background:
      radial-gradient(58% 2px at 50% 0%, rgba(255, 255, 255, 0.96) 0%, rgba(255, 255, 255, 0.42) 55%, transparent 100%),
      linear-gradient(155deg, rgba(255, 255, 255, 0.46) 0%, rgba(255, 255, 255, 0.26) 54%, rgba(250, 249, 245, 0.38) 100%);
    -webkit-backdrop-filter: blur(22px) saturate(1.9) brightness(1.03);
    backdrop-filter: blur(22px) saturate(1.9) brightness(1.03);
    box-shadow:
      0 0 0 0.5px rgba(28, 25, 23, 0.08),
      inset 0 1px 0 rgba(255, 255, 255, 0.94),
      inset 0 -0.5px 0 rgba(28, 25, 23, 0.07),
      inset 1px 0 0 rgba(255, 255, 255, 0.58),
      0 14px 36px -14px rgba(28, 25, 23, 0.16),
      0 2px 8px -2px rgba(28, 25, 23, 0.06);
    transition: background 240ms ease, box-shadow 240ms ease, backdrop-filter 240ms ease;
  }
  .liquid-glass[data-scrolled="true"] {
    background:
      radial-gradient(58% 2px at 50% 0%, rgba(255, 255, 255, 0.98) 0%, rgba(255, 255, 255, 0.48) 55%, transparent 100%),
      linear-gradient(155deg, rgba(255, 255, 255, 0.60) 0%, rgba(255, 255, 255, 0.38) 54%, rgba(250, 249, 245, 0.52) 100%);
  }
  .dark .liquid-glass {
    background:
      radial-gradient(58% 2px at 50% 0%, rgba(255, 255, 255, 0.46) 0%, rgba(255, 255, 255, 0.14) 55%, transparent 100%),
      linear-gradient(155deg, rgba(38, 40, 48, 0.38) 0%, rgba(16, 18, 24, 0.28) 54%, rgba(26, 28, 34, 0.40) 100%);
    -webkit-backdrop-filter: blur(22px) saturate(2.0) brightness(0.92) contrast(1.08);
    backdrop-filter: blur(22px) saturate(2.0) brightness(0.92) contrast(1.08);
    box-shadow:
      0 0 0 0.5px rgba(255, 255, 255, 0.14),
      inset 0 1px 0 rgba(255, 255, 255, 0.28),
      inset 0 -0.5px 0 rgba(255, 255, 255, 0.08),
      inset 1px 0 0 rgba(255, 255, 255, 0.12),
      0 18px 44px -14px rgba(0, 0, 0, 0.64),
      0 2px 10px -2px rgba(0, 0, 0, 0.34);
  }
  .dark .liquid-glass[data-scrolled="true"] {
    background:
      radial-gradient(58% 2px at 50% 0%, rgba(255, 255, 255, 0.52) 0%, rgba(255, 255, 255, 0.18) 55%, transparent 100%),
      linear-gradient(155deg, rgba(34, 36, 44, 0.50) 0%, rgba(14, 16, 22, 0.42) 54%, rgba(22, 24, 30, 0.52) 100%);
  }

  .liquid-glass::before,
  .liquid-glass-subtle::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    padding: 1px;
    pointer-events: none;
    z-index: 2;
    background: conic-gradient(
      from 195deg,
      rgba(255, 255, 255, 0.92) 0deg,
      rgba(255, 255, 255, 0.22) 68deg,
      rgba(255, 255, 255, 0.62) 148deg,
      rgba(255, 255, 255, 0.14) 224deg,
      rgba(255, 255, 255, 0.88) 318deg,
      rgba(255, 255, 255, 0.92) 360deg
    );
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0);
    mask-composite: exclude;
  }
  .dark .liquid-glass::before,
  .dark .liquid-glass-subtle::before {
    background: conic-gradient(
      from 195deg,
      rgba(255, 255, 255, 0.46) 0deg,
      rgba(255, 255, 255, 0.06) 68deg,
      rgba(207, 174, 119, 0.28) 148deg,
      rgba(255, 255, 255, 0.04) 224deg,
      rgba(255, 255, 255, 0.36) 318deg,
      rgba(255, 255, 255, 0.46) 360deg
    );
  }

  .liquid-glass::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    z-index: 1;
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.22) 0%, transparent 32%),
      radial-gradient(85% 48% at 50% 105%, rgba(255, 255, 255, 0.30) 0%, transparent 70%);
  }
  .dark .liquid-glass::after {
    background:
      linear-gradient(180deg, rgba(255, 255, 255, 0.07) 0%, transparent 34%),
      radial-gradient(85% 48% at 50% 105%, rgba(207, 174, 119, 0.08) 0%, transparent 70%);
  }

  /* Chromium-only SVG SDF rounded-pill bevel edge refraction */
  html[data-lg-refract="1"] .liquid-glass-lens {
    backdrop-filter: url(#lg-pill-lens) blur(10px) saturate(1.9) brightness(1.03);
  }
  html[data-lg-refract="1"].dark .liquid-glass-lens {
    backdrop-filter: url(#lg-pill-lens) blur(10px) saturate(2.0) brightness(0.92) contrast(1.08);
  }
}
```

### 4.4 Accessibility & Fallback Guards (Mandatory)
Always include all three fallbacks:
- `@supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px)))` → solid `0.96` surface + hide `.header-blur-veil`.
- `@media (prefers-reduced-transparency: reduce)` → disable `backdrop-filter`, raise opacity to `0.96`, hide `::before`/`::after` glints.
- `@media (prefers-reduced-motion: reduce)` → disable transition timings on `.liquid-glass` and `.header-blur-veil`.

### 4.5 Double-Bezel Framing & Stationery Surfaces
- **`.double-bezel`:** Outer translucent frame (`rounded-2xl p-1 sm:p-1.5`, `blur(16px) saturate(1.65)`).
- **`.double-bezel-inner`:** Inner crisp card (`rounded-[13px] sm:rounded-[12px]`, `bg-white/62 dark:bg-zinc-900/48`, concentric corner radius = outer radius minus padding!).
- **`.paper-grain`:** Subtle cotton-paper radial dot grain (`16px 16px`, `0.032` alpha) for document sheets in light mode.
- **`.skeleton-shimmer`:** Soft horizontal shimmer bars before first streamed token arrives.
- **`.scroll-fade-x`:** Masked horizontal edge fade for scrollable mobile chip strips.

---

## 5. Progressive Chromium-Only SDF Edge Refraction

Generate a rounded-pill signed-distance-field (SDF) bevel displacement PNG (`R = dx`, `G = dy`, neutral `#808080`) on an offscreen `<canvas>` whenever the pill resizes (`ResizeObserver`):
- Set `html[data-lg-refract="1"]` via Chromium UA check (`'chrome' in window && !/Firefox\//i.test(ua) && !/^((?!chrome|android).)*safari/i.test(ua)`). Do **not** rely on `@supports (backdrop-filter: url(...))`, which reports false positives on Safari/Firefox.
- Always set `colorInterpolationFilters="sRGB"` on `<filter>` (the default `linearRGB` shifts neutral gray `#808080` and tints pixels).
- Never apply `display: none` to the SVG host — use `width="0" height="0" style={{ position: 'absolute', pointerEvents: 'none', overflow: 'hidden' }}`.
- Reference implementation in this repo: `services/liquidGlass.ts` (`useLiquidGlassRefract`).

---

## 6. Six Backdrop-Root & Layering Pitfalls (Never Repeat)

1. **Nested `backdrop-filter` traps children:** Put `.liquid-glass` on a **sibling `aria-hidden` `absolute inset-0 -z-10`** layer inside the header container so dropdown popovers blur the live scrolling page rather than the header background.
2. **Never combine `backdrop-blur-*` on the same element as `.liquid-glass`:** One overrides the other.
3. **Avoid `overflow-hidden` on a `.liquid-glass` element:** Safari clips/flattens the GPU blur layer; put `overflow-hidden` on inner track/content wrappers instead.
4. **Keep interactive content at `relative z-10`:** Ensures text and controls sit sharply above `::before` (`z-index: 2`) and `::after` (`z-index: 1`).
5. **Decouple modal scrims:** Render `bg-black/45` as a sibling backdrop layer with **no** `backdrop-blur-*` wrapping the modal dialog — let the dialog's own `.liquid-glass` blur the sharp page behind it.
6. **Use `fixed top-0` with safe-area padding + matching `<main>` top offset:** `pt-[max(0.625rem,env(safe-area-inset-top))]` on `<header>`, `pt-24 sm:pt-28` on `<main>`, and `overflow-x-clip` on `<body>` (never `overflow-x-hidden`, which can interfere with sticky/fixed elements).

---

## 7. Motion, Sliding Controls & Theme Toggle

- **Directional Diagonal Curtain Transition:** Set `html[data-theme-dir="to-dark"|"to-light"]` and run `document.startViewTransition()` with parallel diagonal `clip-path: polygon(...)` sweeps (`theme-sweep-dark` right→left, `theme-sweep-light` left→right, `0.56s cubic-bezier(0.22, 1, 0.36, 1)`, `mix-blend-mode: normal`, `will-change: clip-path, opacity`).
- **Fallback:** Soft full-screen fade veil (`.theme-fade-fallback`, `0.44s`) when View Transitions are unavailable, plus `prefers-reduced-motion: reduce` disablement.
- **Sliding Segmented Controls (`useSlidingIndicator`):** Measure the active button with `ResizeObserver` and slide a single pill indicator via `translate3d` + `width`/`height` (`duration-300 ease-[cubic-bezier(0.32,1.12,0.4,1)]`, `motion-reduce:transition-none`) across variable-width bars and 2×2 mobile grids.
- **High-Refresh Compositor Hygiene:** Isolate fixed ambient gradients (`contain: strict; transform: translateZ(0)`) and blur veils (`contain: layout style; transform: translateZ(0)`); never transition `backdrop-filter` on scroll; apply `touch-action: manipulation` on interactive controls.
- **Micro-Interactions:** `active:scale-[0.98]` on buttons, springy sliding thumb (`role="switch"`) with sun↔moon rotate/scale morph, subtle `animate-pulse` only on real live-status dots.

---

## 8. Precision Hybrid Microcopy Standard

For tools viewed by both everyday users and technical evaluators:

| Rule | Do | Don't |
|---|---|---|
| Primary headings = plain task language | `Your Resume`, `Job Description`, `Saved Drafts`, `Job Tracker` | `Candidate Profile`, `Target Specification`, `Local Repository`, `Application Pipeline` |
| Technical signal lives in secondary badges/kickers/footer | `ATS Match` + `Local Engine`, `Optional · BYOK`, `IndexedDB`, `Server-Verified Authentication · SSRF Protected` | Stuffing acronyms into primary button labels or overclaiming tech |
| Clarify distinct controls with 1-line subtitles | **Writing Mode:** *"Choose model speed, depth, or link reading."* / **Tone:** *"Adjusts voice and style without changing the model or your facts."* | Leaving two similar-looking controls unexplained |
| State exact data flow honestly | *"Client-side PDF/DOCX/.tex parsing · Extracted text sent only on generate · Stored locally"* | *"Documents never leave your machine"* (when extracted text is sent on submit) |
| Match UI labels to real behavior | `From URL` (fetches one pasted URL), `220–420 words` (matches analyzer threshold) | `Search Grounding` (when no web search happens), conflicting word ranges |

---

## 9. Starter Checklist — Applying This Design to a New Project

Copy this summary into a new project brief when building from or upgrading this design language:

```text
Design System: Editorial Stationery × iOS 26/27 Liquid Glass
- Palette: Warm alabaster light (#faf9f5) + obsidian dark (#0e1014); bronze accent (#bc9250 / #a4783e / #cfae77); sage secondary (#548c62 / #78a984). Zero neon gradients.
- Fonts: Instrument Sans (UI), Playfair Display (display/brand accents), Source Serif 4 (long-form reading, ~65ch), system monospace kickers, tabular-nums for all metrics.
- Glass Architecture (in @layer components):
  1. Fixed `.ambient-canvas` radial orb + 24px dot background (never `background-attachment: fixed`).
  2. Fixed top header pill + sibling `.header-blur-veil` (22px + 9px masked progressive blur).
  3. `.liquid-glass` on a sibling `-z-10` layer (light 0.26–0.46 alpha, dark Smoked Obsidian 0.28–0.40 alpha with brightness(0.92) contrast(1.08) saturate(2.0), top-edge radial gleam, conic-gradient `::before` masked rim, `::after` caustic wash, scroll-reactive `[data-scrolled="true"]`).
  4. Optional Chromium-only SVG SDF bevel displacement refraction (`colorInterpolationFilters="sRGB"`).
  5. `.double-bezel` / `.double-bezel-inner` concentric rounded frames for main workspace cards.
  6. Decouple all nested backdrop roots; never put `overflow-hidden` on a glass container; keep interactive content at `relative z-10`.
  7. Include `@supports`, `prefers-reduced-transparency`, and `prefers-reduced-motion` fallbacks.
- Theme toggle: Directional parallel diagonal curtain View Transition (+ fade veil fallback) & sliding `role="switch"` pill.
- Segmented controls: Single GPU-composited sliding pill indicator (`ResizeObserver` + `translate3d`) across all option bars.
- Copy: Precision Hybrid — plain human headings paired with accurate, subtle secondary technical badges.
```

---

## 10. Production UX & Layout Patterns

Patterns refined during production usage that generalize cleanly across other tools:

1. **Fixed-Header Anchor Clearance (`scroll-mt-24`):** Apply `scroll-mt-24` on every scroll target (`#cover-letter-sheet`, inline editors) so `scrollIntoView` clears the floating top header pill on both mobile and desktop.
2. **Post-Mount Auto-Scroll Timing:** When collapsible action decks or checklists mount above a result sheet after loading finishes, trigger `scrollIntoView` from a post-finish `useEffect` with double `requestAnimationFrame` so the scroll lands on the final post-layout coordinates instead of overshooting onto controls above.
3. **Floating Contextual Toast Pill:** Pair direct auto-scroll to primary output with a compact, 8s auto-dismissing bottom-center `.liquid-glass` pill offering a one-click jump back to secondary controls (`Options ↑`) and a dismiss control (`×`).
4. **Actionable Inline Audits:** Never display bare counts alone (`"2 long sentences"`). Pair each flagged item with a short quoted preview, exact count (`tabular-nums`), hover tooltips explaining check scope, and a one-click jump button (`Fix in Edit`) directly into the editor.
5. **Theme-Stable Third-Party Auth Buttons:** Keep official third-party buttons (e.g., Google Identity Services `filled_black` pill) locked inside a color-matched rounded wrapper (`bg-[#131314]`, explicit `min-h-[32px]` / `min-h-[40px]`, `colorScheme: 'light'`) so light/dark toggles never re-render the iframe or cause font weight flicker.
6. **Unified Translucent KPI Surfaces:** When displaying metric grids beside glass panels, keep all cards on identical translucent tints (`bg-white/55 dark:bg-white/[0.045]`) with aligned stepper controls rather than mixing solid black and tinted cards.
