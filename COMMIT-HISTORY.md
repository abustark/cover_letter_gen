# cover_letter_gen Commit Log

This document tracks every commit following the `2.0.x` versioning schema:

- Sequence: `2.0.1`, `2.0.2`, ..., `2.0.9`, `2.0.10` ➔ `2.1.0`, `2.1.1`, ..., `2.1.10` ➔ `2.2.0`, etc. The third number never exceeds `.10`.
- Format: `<version> - <short sentence>`
- **One version number per release batch** — not per issue, not per commit: a single batch of related changes consumes one version number, and follow-up fixes within that batch share the same number.

> ### 📌 Next version — **keep this line current, every commit**
> - **`main` → `2.9.3`** (current head is `2.9.2` — see below)

---

## Commit History

### 2.9.2 - finalize README, PROJECT-INFO, and UI-DESIGN-LANGUAGE after full gate pass

- **Date**: 2026-12-29
- **Summary**: synced documentation with all `v2.8.8`–`v2.9.1` UI, icon, theme transition, high-refresh compositor, and sliding segmented-control upgrades following a full passing local verification run (`typecheck`, 75/75 `bun test`, `check:api`, and production `vite build`).
- **Changes**:
  - `README.md`: updated Studio Experience and Dark/Light Theme rows with full-width `StepProgressRail`, `EmptyDraftsIcon` / `EmptyLetterIcon` / `UserIcon`, `useSlidingIndicator` sliding pills across all segmented controls, diagonal curtain theme transition + `role="switch"` pill, `120Hz+` compositor optimizations, enlarged `Download Resume:` label, and spaced `IndexedDB` badge.
  - `PROJECT-INFO.md`: replaced legacy teardrop wave references with directional diagonal curtain transitions + high-refresh tuning, updated UI architecture and file map (`useSlidingIndicator`, `StepProgressRail`, `TrackerSection`, `Header`), and bumped to `v2.9.2`.
  - `UI-DESIGN-LANGUAGE.md`: updated Section 7 and starter checklist with directional diagonal curtain wipes, `useSlidingIndicator` sliding pill specification, and high-refresh compositor hygiene rules.
  - Synchronized version metadata to `2.9.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.9.1 - add smooth sliding pill transitions across all segmented controls

- **Date**: 2026-12-29
- **Summary**: added a GPU-composited sliding active pill indicator (`useSlidingIndicator`) across every segmented control bar and tab switcher in the app.
- **Changes**:
  - `components/UI.tsx`: added `useSlidingIndicator` (`ResizeObserver`-backed `translate3d` + `width`/`height` sliding pill with `motion-reduce:transition-none`) and upgraded `Segmented` so `Writing Mode`, `Job Description` (`Text`/`URL`), `Tone`, and `Target Length` glide smoothly across options (including 2×2 mobile grids).
  - `components/InputSection.tsx`: switched `Target Length` (`Concise`/`Standard`/`Detailed`) to the shared sliding `Segmented` control.
  - `App.tsx`: upgraded `Stacked`/`Split` layout toggle and `Saved Drafts`/`Job Tracker` Archive Dock tabs with `useSlidingIndicator`.
  - `components/TrackerSection.tsx`: upgraded `List`/`Board` view switcher with `useSlidingIndicator`.
  - `components/OutputSection.tsx`: upgraded `Preview`/`Edit`/`Compare` view switcher with `useSlidingIndicator`.
  - Synchronized version metadata to `2.9.1` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.9.0 - enlarge Download Resume label and add spacing to IndexedDB badge

- **Date**: 2026-12-29
- **Summary**: improved legibility and spacing on the `Download Resume:` export row label and the `IndexedDB` badge beside `Job Tracker`.
- **Changes**:
  - `components/InputSection.tsx`: enlarged `Download Resume:` from `11px` muted monospace to crisp `12px–13px` semibold UI typography with slightly wider dot spacing.
  - `components/TrackerSection.tsx`: gave the `IndexedDB` pill wider padding (`px-2.5 py-1`), `10px` monospace text, `tracking-[0.12em]`, `leading-none`, and `ml-1` offset from the `Job Tracker` heading.
  - Synchronized version metadata to `2.9.0` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.10 - add EmptyLetterIcon and high-refresh compositor optimizations

- **Date**: 2026-12-29
- **Summary**: replaced the empty cover-letter placeholder icon with a bespoke editorial manuscript + pen nib icon and tuned CSS compositor isolation, theme transitions, touch responsiveness, and render-path memoization for smooth 120Hz/144Hz/240Hz rendering.
- **Changes**:
  - `components/icons.tsx`, `components/OutputSection.tsx`: added `EmptyLetterIcon` (folded manuscript sheet, clean ruled lines, amber pen nib) inside a rounded translucent tile for the `"Your cover letter will appear here"` placeholder.
  - `index.css`: promoted `.ambient-canvas` (`contain: strict; transform: translateZ(0)`) and `.header-blur-veil` (`contain: layout style; transform: translateZ(0)`) onto dedicated GPU compositor layers; removed `backdrop-filter` from the `.liquid-glass` scroll transition list to prevent per-frame blur repaints; added `will-change: clip-path, opacity` on `::view-transition-new(root)`; added `touch-action: manipulation` on interactive controls; added `.render-auto` (`content-visibility: auto`).
  - `App.tsx`: memoized `liveAts` via `useMemo` to eliminate duplicate `analyzeAtsSync` calls during streaming/re-renders and applied `.render-auto` to the static `<footer>`.
  - Synchronized version metadata to `2.8.10` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md` (next version rolls over to `2.9.0`).

### 2.8.9 - balance StepProgressRail width, upgrade icons, sliding theme toggle, and diagonal theme transition

- **Date**: 2026-12-29
- **Summary**: balanced the desktop progress rail spacing, replaced the default guest avatar and empty-drafts icons, introduced a dynamic sliding pill theme toggle on both desktop and mobile, and switched the dark/light mode transition to a directional diagonal curtain sweep.
- **Changes**:
  - `components/StepProgressRail.tsx`: removed the `max-w-[48px]` cap on desktop connector lines and replaced `ml-auto` on the completion counter with a subtle left divider so all 4 steps distribute evenly across the full rail width without empty trailing space.
  - `components/icons.tsx`, `components/DraftsSection.tsx`: refined `UserIcon` into a balanced modern guest avatar glyph and added `EmptyDraftsIcon` (layered editorial stationery sheets with ruled lines and an amber seal) framed inside a rounded translucent tile in the empty `Saved Drafts` state.
  - `components/Header.tsx`: replaced the static desktop theme button with a tactile sliding pill switch (`role="switch"`) with sun↔moon rotate/scale morph visible on both PC and mobile, upgraded the popover `Appearance` toggle with a sliding active indicator, and refined the guest avatar button surface.
  - `index.css`: replaced the circular teardrop ripple transition with directional parallel diagonal curtain wipes (`theme-sweep-dark` right-to-left, `theme-sweep-light` left-to-right, `mix-blend-mode: normal`, `0.56s`) plus a soft full-screen fade fallback and `prefers-reduced-motion` guard.
  - Synchronized version metadata to `2.8.9` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.8 - refresh README showcase screenshots with current Liquid Glass UI

- **Date**: 2026-12-27
- **Summary**: replaced `docs/assets/covercraft-home-light.png` and `docs/assets/covercraft-home-dark.png` with fresh desktop (`1280×800`) captures of the live `coverltr.vercel.app` Liquid Glass interface.
- **Changes**:
  - Updated `docs/assets/covercraft-home-light.png` and `docs/assets/covercraft-home-dark.png`.
  - Synchronized version metadata to `2.8.8` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.7 - synchronize README, PROJECT-INFO, and UI-DESIGN-LANGUAGE with current site

- **Date**: 2026-12-26
- **Summary**: brought repository documentation into full alignment with the live `v2.8.x` implementation so `README.md`, `PROJECT-INFO.md`, `UI-DESIGN-LANGUAGE.md`, and `COMMIT-HISTORY.md` accurately describe every shipped feature, security boundary, and design pattern.
- **Changes**:
  - `README.md`: updated Google Auth (`<GoogleLogin />` FedCM/One Tap inside matched `#131314` wrapper), calibrated Overleaf PDF metrics (`0.5in`/`36pt`, `22pt` name, `RGB(25,45,70)` rules, `10pt` body/bullets, `13pt` indent, `11.8pt` leading) + **Open in Overleaf ↗**, `vercel.json` CSP `form-action 'self' https://www.overleaf.com`, **Style & AI Cliché Check** / **Number & Fact Check** + `Fix in Edit`, 3-line cover letter contact header, post-generation auto-scroll + floating options toast, `Job Tracker` subtitle + unified KPI cards, Precision Hybrid labels, and honest client-side extraction/transmission wording.
  - `PROJECT-INFO.md`: updated Tech Stack (`zod`, `jszip`, `jspdf`, FedCM `<GoogleLogin />`), Section 3.2 to current Precision Hybrid UI labels, Section 4.1 auth architecture, Section 5.13 Overleaf PDF & handoff, new Section 5.15 Style & Factuality Audit + prompt rhythm guards, resume bullets, Feature → Mechanism table, and honest privacy note; bumped to `v2.8.7`.
  - `UI-DESIGN-LANGUAGE.md`: added Section 10 documenting production UX/layout patterns (`scroll-mt-24` clearance, post-mount double-`rAF` auto-scroll, floating contextual toast pill, actionable inline audits, theme-stable third-party auth wrapper, and unified translucent KPI surfaces).
  - Synchronized version metadata to `2.8.7` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.6 - tighten style/fact checks, show long sentences, and prevent clichés in prompts

- **Date**: 2026-12-26
- **Summary**: upgraded the post-generation Style & Factuality Audit UX (zero extra API tokens) and added sentence-rhythm and anti-cliché rules directly to the cover letter system prompts.
- **Changes**:
  - `api/openrouter.ts`, `server/prompts.ts`: added `Sentence Rhythm & Clarity` rules instructing generation to target 15–28 words per sentence (avoiding >35 words, at most 1–2 if unavoidable) and avoid common cover-letter clichés in favor of plain, concrete verbs grounded in the resume.
  - `services/factualityVerifier.ts`:
    - Added `longSentences: LongSentenceFlag[]` (`preview` + `wordCount`) to `StyleAuditReport` while keeping `longSentenceCount`; split sentences on blank-line breaks as well as terminal punctuation so header/greeting lines do not merge into body sentences.
    - Tightened `verifyCoverLetterFactuality` matching with unit/boundary checks (`98%` requires `%`/`percent` instead of matching bare `"98"` in phone numbers/addresses; multipliers, `R²` scores, currencies, durations, comma-separated counts, and years use exact boundary matching).
    - Extended claim extraction for `₹`/`INR`/`£`/`€` currencies (with optional `lakh`/`crore`/`k`/`m`/`b`), `R²`/`R^2` decimal scores, comma-separated counts (deduplicated against currency/duration matches), and `N(+)? years/months/users/clients/engineers/associates/teams/projects/pipelines/tests`.
  - `components/OutputSection.tsx`:
    - Renamed `Automated Claim Cross-Check` to **`Number & Fact Check`** with an explanatory tooltip.
    - Listed flagged long sentences with a quoted short preview and exact word count inside `Style & AI Cliché Check`.
    - Added a one-click **`Fix in Edit`** button beside flagged clichés / long sentences that switches to `cover-letter` Edit mode and scrolls/focuses `#cover-letter-inline-editor` (with `scroll-mt-24` clearance).
  - Synchronized version metadata to `2.8.6` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.5 - re-scroll to cover letter sheet after Action Deck and checklist mount

- **Date**: 2026-12-26
- **Summary**: fixed generation auto-scroll landing on the Action Deck / Review Before Sending checklist instead of the cover letter on both desktop and mobile.
- **Changes**:
  - `App.tsx`: added a post-generation `useEffect` (`!isLoading && showOptionsHint && coverLetter`) calling double-`rAF` `scrollToLetterSheet()` so scrolling targets `#cover-letter-sheet` **after** the Action Deck and Review Before Sending checklist finish mounting above it (preventing ~600px layout shift pushing the letter below the fold).
  - Synchronized version metadata to `2.8.5` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.4 - auto-scroll to cover letter sheet and add floating options toast

- **Date**: 2026-12-26
- **Summary**: changed generation auto-scroll to jump directly to the cover letter sheet (`#cover-letter-sheet`) instead of the action header above it, and added a sleek auto-dismissing Liquid Glass floating toast pointing to Save, Export, & Interview Prep options above.
- **Changes**:
  - `components/OutputSection.tsx`: added `id="cover-letter-sheet"` and `scroll-mt-24` to the preview `<article>` so it clears the fixed header pill.
  - `App.tsx`: added `scrollToLetterSheet()` (using `requestAnimationFrame` on first streamed chunk or completion) and an 8-second auto-dismissing floating `liquid-glass` status pill with an **Options ↑** jump button and dismiss control.
  - Synchronized version metadata to `2.8.4` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.3 - standardize 3-line cover letter contact header format in generation prompts

- **Date**: 2026-12-26
- **Summary**: updated the cover letter system prompt in both `api/openrouter.ts` and `server/prompts.ts` to format the candidate header cleanly across 3 balanced lines (`Name` / `Email • Phone • City` / `LinkedIn • Portfolio • GitHub`), using only verified fields present in the resume and preventing dangling trailing bullets.
- **Changes**:
  - `api/openrouter.ts` & `server/prompts.ts`: added explicit 3-line `Header` formatting instructions before the greeting (with no trailing `•` and only verified contact/link values from `<candidate_resume>`).
  - Synchronized version metadata to `2.8.3` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.2 - replace sample toggle icon and switch RegenerateIcon to full rotate circle

- **Date**: 2026-12-26
- **Summary**: replaced the broken lightbulb SVG path used on Sample Resume / Sample Job toggles with a clean document-preview icon (`SampleDocIcon`), and updated `RegenerateIcon` to a full circular clockwise rotate arrow.
- **Changes**:
  - `components/icons.tsx`: fixed `LightbulbIcon` SVG path, added `SampleDocIcon`, and replaced `RegenerateIcon` with a crisp full-circle rotate arrow.
  - `components/InputSection.tsx`: switched `ExampleToggle` to `SampleDocIcon`.
  - Synchronized version metadata to `2.8.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.1 - add Job Tracker description and polish mobile buttons and AnalyticsPanel glass

- **Date**: 2026-12-26
- **Summary**: added a concise helper description under **Job Tracker**, upgraded header action button sizing/glass styling, aligned the Weekly Goal Target stepper on mobile, and unified all 4 KPI stat cards into matching translucent glass surfaces.
- **Changes**:
  - `components/TrackerSection.tsx`: added subtitle describing local job tracking; bumped action buttons to `min-h-[38px] rounded-xl gap-2` with matching translucent surfaces.
  - `components/AnalyticsPanel.tsx`: wrapped Target `− / +` stepper inside a sleek pill aligned under the goal text on mobile; unified all 4 KPI cards (`Total`, `Avg Match`, `Interviews`, `Response Rate`) to `bg-white/55 dark:bg-white/[0.045] border border-black/6 dark:border-white/10`.
  - Synchronized version metadata to `2.8.1` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.8.0 - calibrate in-browser PDF typography to exact Charter/Slate-Navy .tex reference

- **Date**: 2026-12-26
- **Summary**: matched the instant in-browser PDF compiler font sizes (`10pt` body/bullets/headings), bullet indent (`13pt`), leading (`11.8pt`), and Education entry gap (`5pt`) directly to the reference `.tex` specification (whose preamble in `generateLatexFromResumeText` already matches verbatim).
- **Changes**:
  - `services/resumeExportService.ts`: calibrated `drawContactHeader` and `compileLatexSourceToPdf` metrics to match the `0.5in` Charter/Slate-Navy LaTeX template (`10pt` uniform `\small` body, `13pt` bullet indent, `11.8–12.2pt` leading, `5pt` Education spacing).
  - Synchronized version metadata to `2.8.0` (rollover from `2.7.10`) across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.10 - add one-click Open in Overleaf LaTeX export and allow CSP form-action

- **Date**: 2026-12-26
- **Summary**: added a zero-backend one-click **Open in Overleaf ↗** button alongside instant in-app PDF and `.tex` downloads so users can compile 100% authentic TeX Live PDFs without hosting a separate LaTeX microservice.
- **Changes**:
  - `services/resumeExportService.ts`: added `openLatexInOverleaf(latexContent, filename)` using an inline `encoded_snip` + `snip_name[]` form POST to `https://www.overleaf.com/docs` in a new tab (zero backend or public URL upload required).
  - `components/InputSection.tsx`: added the responsive **Open in Overleaf ↗** button inside the Download Resume action bar.
  - `vercel.json`: updated CSP `form-action` from `'self'` to `'self' https://www.overleaf.com` so production form submission works cleanly.
  - Synchronized version metadata to `2.7.10` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md` (next version rolls over to `2.8.0`).

### 2.7.9 - reserve matching dark pill frame for GoogleLogin iframe mount

- **Date**: 2026-12-26
- **Summary**: matched the `GoogleButton` wrapper background (`#131314`) and minimum pill height (`32px` / `40px`) to Google's `filled_black` iframe to prevent brief light-box flashes and layout shifts when the popover opens.
- **Changes**:
  - `components/GoogleButton.tsx`: added `bg-[#131314]` and `min-h-[32px]` / `min-h-[40px]` on the rounded pill wrapper.
  - Synchronized version metadata to `2.7.9` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.8 - remove protruding bottom progress line from StepProgressRail card

- **Date**: 2026-12-26
- **Summary**: removed the 2px bottom progress track bar inside `StepProgressRail` that extended past the rounded bottom corners of the Liquid Glass card on mobile.
- **Changes**:
  - `components/StepProgressRail.tsx`: removed the bottom progress track element and unused `progressPercent` calculation so the rounded specular glass border stays completely clean.
  - Synchronized version metadata to `2.7.8` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.7 - restore AGENTS.md and confirm stray files absent

- **Date**: 2026-12-26
- **Summary**: restored `AGENTS.md` verbatim from `0003693` and confirmed `.cursorrules` and `HANDOFF.md` are absent from the repository.
- **Changes**:
  - Restored `AGENTS.md` byte-for-byte from `0003693` without modifications.
  - Updated `README.md` and `PROJECT-INFO.md` directory indexes to list `AGENTS.md` alongside `UI-DESIGN-LANGUAGE.md`.
  - Synchronized version metadata to `2.7.7` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.6 - clean repository docs and add standalone UI-DESIGN-LANGUAGE.md

- **Date**: 2026-12-26
- **Summary**: removed internal workflow notes and cross-repo references, streamlined project docs for clarity, and documented the complete Liquid Glass & editorial system in a standalone reusable reference.
- **Changes**:
  - Removed internal workflow instructions file and cleaned outdated internal/cross-repo wording across `README.md`, `PROJECT-INFO.md`, `COMMIT-HISTORY.md`, `index.css`, `docs/bugs-and-fixes/`, and `docs/sandbox-browser/` (renamed legacy browser override env var → `CHROME_PATH` in the sandbox launcher kit).
  - Created `UI-DESIGN-LANGUAGE.md` capturing color tokens, typography stack, `@layer components` Liquid Glass & blur-veil optical CSS recipes, Chromium SDF refraction pattern, backdrop-root rules, theme wave transition, Precision Hybrid copywriting standard, and a reusable starter checklist.
  - Synchronized version metadata to `2.7.6` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.5 - apply Precision Hybrid copy, restore tech footer badges, and clarify Writing Mode vs Tone

- **Date**: 2026-12-26
- **Summary**: a editorial and technical copy review balancing everyday usability and recruiter/portfolio signal, restoring the techy footer credibility badges accurately, and clarifying Writing Mode vs. Tone with short subtitles.
- **Changes**:
  - `components/Header.tsx`: restored `STUDIO` pill next to `CoverCraft` (matching footer `CoverCraft Studio`) while keeping the redundant tagline removed.
  - `components/ModeSelector.tsx` & `components/InputSection.tsx`: added one-line subtitle under **Writing Mode** (*"Choose model speed, depth, or link reading — facts stay grounded in your resume."*) and sharpened **Tone** subtitle (*"Adjusts voice and style without changing the model or your facts."*).
  - `components/AtsScoreCard.tsx`, `components/OutputSection.tsx`, `components/TrackerSection.tsx`, `components/ByokModal.tsx`, `components/ResumeVaultModal.tsx`: adopted Precision Hybrid secondary badges (`ATS Match` + truthful `Local Engine`, `Factuality Check`, `IndexedDB`, `Optional · BYOK`, `IndexedDB · On This Device`) while keeping primary headings plain and scannable. Avoided falsely claiming `Rust AST` or live WASM (since `public/wasm/ats_engine_bg.wasm` is not currently bundled).
  - `App.tsx`: restored `Server-Verified Authentication · SSRF Protected` footer pills and updated privacy line to truthful technical copy (*"Client-side PDF/DOCX/.tex parsing · Extracted text sent only on generate · Drafts & tracker stored locally (IndexedDB/localStorage)"*).
  - Synchronized version metadata to `2.7.5` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.4 - add post-push GitHub CI verification rule

- **Date**: 2026-12-26
- **Summary**: add a rule to always check GitHub Actions CI after pushing so broken builds (like `v2.6.10`–`v2.7.2` silently blocking Vercel deploys) are caught immediately.
- **Changes**:
  - Synchronized version metadata to `2.7.4` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.3 - fix TypeScript error in OutputSection highlightPreview blocking CI and Vercel deploys

- **Date**: 2026-12-26
- **Summary**: every commit since `v2.6.10` (`f4762c4` through `14d0512`) failed GitHub Actions CI (`tsc --noEmit` exit code 2) — and blocked Vercel production builds from deploying either Liquid Glass UI revamp — due to `Set<unknown>` type inference in `components/OutputSection.tsx` `highlightPreview`.
- **Changes**:
  - `components/OutputSection.tsx`: explicitly typed `rawKeywords: string[]` and `new Set<string>(...)` in `highlightPreview`, fixing all 4 TS2339 errors on lines 180, 181, and 190.
  - Synchronized version metadata to `2.7.3` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.2 - true iOS 26/27 Liquid Glass header/UI, remove nested READMEs, and full copy/bug audit

- **Date**: 2026-12-26
- **Summary**: deleting all 6 remaining nested READMEs so root `README.md` is the sole README, upgrading the UI to visibly translucent iOS 26/27 Liquid Glass (especially the floating header nav bar, informed by Telegram, Threads, X), and applying the full copy/wording cleanup & bug audit.
- **Changes**:
  - **Removed all 6 nested READMEs**: deleted `crates/ats_engine/README.md`, `crates/fetch_url/README.md`, `crates/pdf_engine/README.md`, `docs/bugs-and-fixes/README.md`, `docs/microservices/README.md`, and `docs/sandbox-browser/README.md`. Updated root `README.md` and `PROJECT-INFO.md` accordingly.
  - **True iOS 26/27 Liquid Glass engine (`index.css`, `index.html`, `services/liquidGlass.ts`, `components/Header.tsx`, `App.tsx`)**:
    - Replaced opaque `@layer utilities` glass rules with `@layer components` ultra-translucent light (`0.26–0.46`) & Smoked Obsidian dark (`0.28–0.40`, `brightness(0.92) contrast(1.08) saturate(2.0)`) glass featuring centered top-edge gleams, `conic-gradient` `::before` specular rims (`mask-composite: exclude`), `::after` caustic sheen, scroll-reactive `[data-scrolled="true"]` frosting, and reduced-transparency / reduced-motion / no-backdrop-filter fallbacks.
    - Replaced `bg-ambient` + broken `background-attachment: fixed` with a fixed luminous `.ambient-canvas` orb & 24px dot texture behind the page.
    - Switched `<header>` to `fixed top-0`, added the two-tier masked `.header-blur-veil` (`22px` + `9px`), moved the `.liquid-glass .liquid-glass-lens` plane onto a sibling `aria-hidden` layer so the account popover is no longer nested inside a backdrop root, and added progressive Chromium-only SDF rounded-pill bevel refraction via `services/liquidGlass.ts` (`colorInterpolationFilters="sRGB"`).
    - Decoupled nested backdrop roots in `App.tsx`, `StepProgressRail.tsx` (removed `overflow-hidden` clipping), `ModeSelector.tsx`, `ByokModal.tsx`, `ResumeVaultModal.tsx`, `OutputSection.tsx`, `DraftsSection.tsx`, and `TrackerSection.tsx`.
  - **Bug fixes & full copy/wording audit across all UI components**:
    - Fixed `InputSection.tsx` bug where `JOB_TYPES = ['Text', 'URL']` mismatched `JobDescriptionInputType.Url` (`'Url'`), breaking the active tab highlight and URL `useEffect`.
    - Gated `GoogleButton.tsx` `VITE_GOOGLE_CLIENT_ID` / `.env.local` setup message behind `import.meta.env.DEV`.
    - Fixed Header false `"synchronize your drafts"` claim, aligned `OutputSection.tsx` checklist word count (`220–420 words`) with `styleAudit`, fixed `AnalyticsPanel.tsx` weekly goal wording (`added this week`), aligned `App.tsx` footer privacy note with extracted-text behavior, removed dev jargon/badges (`STUDIO`, `Rust AST Engine`, `IndexedDB`, `Server-Verified Authentication`, `SSRF Protected`, `Optional Power-User Mode`, `Persona`), simplified labels across `Header`, `ModeSelector`, `StepProgressRail`, `InputSection`, `AtsScoreCard`, `OutputSection`, `DraftsSection`, `TrackerSection`, `AnalyticsPanel`, `ByokModal`, `ResumeVaultModal`, and `UpdateNotification`.
  - Added optional `formatLabel` prop to `Segmented` in `components/UI.tsx`.
  - Updated `index.html` (`overflow-x-clip`, synced body bg `#faf9f5` / `#0e1014`, refreshed meta copy).
  - Synchronized version metadata to `2.7.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.

### 2.7.1 - remove legacy handoff and docs/README.md, unify root README, and refresh PROJECT-INFO.md

- **Date**: 2026-12-26
- **Summary**: delete `HANDOFF.md`, keep a single universal root `README.md` (removing duplicate `docs/README.md`), and refresh `PROJECT-INFO.md` strictly as the concise architecture and portfolio reference.
- **Changes**:
  - Deleted `HANDOFF.md` and `docs/README.md`.
  - `README.md`: absorbed the full docs/kits index table directly into the root universal `README.md` and removed links to deleted files.
  - `PROJECT-INFO.md`: removed deleted files from the directory map and updated Sections 10 (`Resume Bullets`, `Portfolio Card Blocks`, `Feature → Mechanism Translation`) and 12 (`Messaging Guidelines`, `Role-Fit Map`) to cover Upstash/KV rate limiting, `Content-Security-Policy`, iOS 26/27 Liquid Glass UI, Outreach suite + scratchpad failover, ATS v2 delta, IndexedDB Kanban CRM, Resume Vault, BYOK, PWA, and 75 passing tests across 10 suites.
  - Synchronized version metadata to `2.7.1` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.7.0 - organize docs index and synchronize all project documentation to v2.7.0

- **Date**: 2026-12-26
- **Summary**: a thorough repository layout audit and complete synchronization of `PROJECT-INFO.md`, `README.md`, `HANDOFF.md`, `docs/README.md`, `.env.example`, and `COMMIT-HISTORY.md`.
- **Changes**:
  - Verified every top-level directory (`api/`, `components/`, `crates/`, `docs/`, `public/`, `scripts/`, `server/`, `services/`, `test/`) is cleanly structured with zero orphaned or misplaced tracked files.
  - `PROJECT-INFO.md`: updated version to `v2.7.0`, runtime to Node 22 LTS / Actions v5, test count to exact `75 tests across 10 suites`, rate limiting (`UPSTASH_REDIS_REST_*` / `KV_REST_API_*` in live `api/*.ts`), `Content-Security-Policy`, iOS 26/27 Liquid Glass design tokens, Outreach & `Length` routing, CLI commands (`check:api`, `check:models`, `build:wasm`), and complete up-to-date repository file tree.
  - `README.md`: synced feature table, Outreach & Liquid Glass summary, CSP & Upstash/KV rate-limiting notes, exact 75-test/10-suite count, and doc links (`HANDOFF.md`, `docs/README.md`).
  - `HANDOFF.md`: updated to `v2.7.0` covering all milestones through `v2.6.10` and live Vercel Redis env status.
  - `docs/README.md`: added `supabase-schema.sql`, `microservices/README.md`, and top-level doc index.
  - `.env.example`: replaced deprecated `Llama 3.3 70B` note with `qwen/qwen3.8-27b`, added `KV_REST_API_*`, optional `VITE_SUPABASE_*`, and optional `AXIOM_*` entries.
  - Synchronized version metadata to `2.7.0` (rollover from `2.6.10`) across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.10 - iOS 26/27 Liquid Glass UI redesign and full zero-token UX/feature suite

- **Date**: 2026-12-26
- **Summary**: implementing every brainstormed idea that uses zero extra free-API tokens (excluding A/B comparison) alongside an iOS 26/27 Liquid Glass transparent blur & specular-edge aesthetic inspired by Telegram, X, and Threads.
- **Changes**:
  - **Liquid Glass design system (`index.css`, `Header.tsx`, `StepProgressRail.tsx`, `OutputSection.tsx`, `ByokModal.tsx`, `ResumeVaultModal.tsx`, `UpdateNotification.tsx`, `App.tsx`)**: added `.liquid-glass` / `.liquid-glass-subtle` tokens (`blur(26px) saturate(190%)`, multi-layered optical specular rim highlights, ambient depth shadows) and richer `.bg-ambient` gradients; applied across the floating pill header, account popover, step progress rail, mode selector strip, Output Action Deck, Focus Reader top bar, Archive Dock tabs, modals, update toast, and refined `.double-bezel` cards.
  - **Easy zero-token UX wins**: live word-count/read-time/length-target badge, one-click `mailto:` button on Cold Email & Thank-You cards, `Clear` buttons + live JD word count, Saved Drafts search + sort (`Newest / Oldest / A–Z`), `.TXT` / `.MD` exports, and desktop Keyboard Shortcuts cheat sheet in the Header menu.
  - **Workflow & intelligence upgrades**: Before → After ATS score delta badge (`72% → 86% (+14%)`), debounced local workspace auto-save/recovery (`covercraft_workspace_v1`), offline AI cliché & long-sentence detector (`auditLetterStyle` in `services/factualityVerifier.ts`), offline company & role auto-detection chip (`services/jdExtractor.ts`), and zero-extra-token cover letter length selector (`concise` / `standard` / `detailed`) wired through `InputSection`, `geminiService`, `server/schemas.ts`, and `api/openrouter.ts`.
  - **Kanban, Highlights, Analytics & Cloud Sync hardening**: added `List / Kanban` toggle with drag-and-drop & `← / →` stage buttons in `TrackerSection.tsx`, toggleable matched-keyword (emerald) & metric (amber) highlight overlay in `OutputSection.tsx`, pure inline SVG Weekly Goal ring + Response Rate by Tone breakdown in `AnalyticsPanel.tsx`, and optional `authJwt` Bearer support in `services/cloudSync.ts`.
  - Synchronized version metadata to `2.6.10` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md` (next version rolls over to `2.7.0`).

### 2.6.9 - wire Upstash Redis rate limiting in self-contained APIs and add CSP header

- **Date**: 2026-12-26
- **Summary**: implement the two remaining hardening items from the security audit (durable Upstash Redis rate limiting across Vercel cold starts and a `Content-Security-Policy` header in `vercel.json`).
- **Changes**:
  - `api/openrouter.ts` & `api/fetch-url.ts`: discovered both self-contained endpoints only ran the in-memory `Map` limiter (even though `server/rateLimiter.ts` already supported Upstash Redis). Added self-contained `checkUpstashRateLimit()` REST pipeline helpers (`INCR`, `EXPIRE ... NX`, `TTL`) with a 2.5s timeout supporting `UPSTASH_REDIS_REST_URL`/`KV_REST_API_URL` and `UPSTASH_REDIS_REST_TOKEN`/`KV_REST_API_TOKEN`, gracefully falling back to in-memory limiting when unset or unreachable.
  - `vercel.json`: added a tailored `Content-Security-Policy` header allowing `'self'`, `'wasm-unsafe-eval'` (Rust WASM engines), Google Identity/FedCM/One Tap (`accounts.google.com`, `oauth2.googleapis.com`, `*.googleusercontent.com`), Google Fonts (`fonts.googleapis.com`, `fonts.gstatic.com`), optional Supabase sync (`*.supabase.co`), and `blob:` workers (`pdfjs-dist`), while setting `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`, `frame-ancestors 'none'`, and `upgrade-insecure-requests`.
  - Synchronized version metadata to `2.6.9` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.8 - complete polish and optional suite (BYOK format, Focus rewrite, Track CTA, Tracker edit, outreach drafts, letterhead, URL preview, tests, CI v5, docs)

- **Date**: 2026-12-26
- **Summary**: implement every polish item and optional feature identified in the repository audit in easy → hard order.
- **Changes**:
  - **BYOK on AI Auto-Format (`services/geminiService.ts`)**: attached `buildByokHeaders()` to `formatResumeText` for full parity with other AI endpoints.
  - **Focus Reader AI Rewrite parity (`components/OutputSection.tsx`)**: targeted `#cover-letter-focus-editor` while in Focus Mode and rendered the `AI Rewrite` bar inside the Focus overlay.
  - **Regression & feature tests (`test/v268Features.test.ts`, `api/openrouter.ts`)**: exported `stripThinkTags` and `looksLikeScratchpad` (keeping `api/openrouter.ts` 100% self-contained) and added unit tests covering `<think>` stripping, character-count scratchpad rejection, `Draft.outreach` validation, and letterhead formatting.
  - **CI Actions upgrade (`.github/workflows/ci.yml`, `.github/workflows/model-health.yml`)**: upgraded `actions/checkout@v5` and `actions/setup-node@v5` (Node 22 LTS) to clear Node 20 runtime deprecation warnings.
  - **Docs sync (`README.md`, `HANDOFF.md`, `PROJECT-INFO.md`)**: updated `HANDOFF.md` from `v2.5.9` → `v2.6.8` and refreshed `README.md` features, test count, outreach routing, and toolchain specs.
  - **One-click `Track` CTA (`components/OutputSection.tsx`, `App.tsx`)**: added `Track` button in the Output Action Deck logging the current letter/company/ATS score directly into Tracker and switching to the Tracker tab.
  - **Tracker inline edit & follow-up badges (`components/TrackerSection.tsx`)**: added `Overdue` / `Due Today` / `Due in Xd` badges plus inline editing for company, role, follow-up date, and notes.
  - **Persist outreach snippets in saved drafts (`types.ts`, `services/draftStorage.ts`, `components/DraftsSection.tsx`, `components/OutputSection.tsx`, `App.tsx`)**: added optional `Draft.outreach`, lifted outreach state into `App.tsx`, restored snippets on draft load, and showed `LI` / `Email` / `Why Us` / `TY` badges on saved cards.
  - **Saved Export Letterhead (`services/letterhead.ts`, `services/pdfExportService.ts`, `components/OutputSection.tsx`)**: added local-only contact letterhead fields (`fullName`, `email`, `phone`, `location`, `linkedinUrl`) automatically prepended to PDF (jsPDF + WASM) and DOCX cover letter exports.
  - **URL-mode `Fetch Preview` (`components/InputSection.tsx`, `App.tsx`)**: added explicit `Fetch Preview` button for HTTPS job URLs, displaying word count + collapsible preview text and feeding fetched postings into ATS scoring, Resume Vault ranking, and Interview Prep.
  - Synchronized version metadata to `2.6.8` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.7 - fix outreach gibberish, redesign outreach cards, and add inline Interview Prep collapse

- **Date**: 2026-12-20
- **Summary**: screenshots showing LinkedIn DM / outreach tabs outputting raw character-counting scratchpad (`52 space\n53 A\n54 t...`), requested a cleaner design for the format switcher & outreach cards, and asked for a collapse/`Hide Prep` button directly inside the Interview Prep card.
- **Changes**:
  - `api/openrouter.ts`: fixed the exact root cause of gibberish in all 4 outreach formats (`linkedin-dm`, `cold-email`, `short-answer`, `thank-you`) — routed outreach to `qwen/qwen3.8-27b` (`GROQ_BULLET_MODEL`) with `maxTokens: 1200`, explicitly passed `reasoning_effort: 'low'` for Groq `gpt-oss` instead of omitting it (which silently defaulted to heavy `medium` reasoning), rewrote the `linkedin-dm` prompt to target ~35–42 words without triggering character-counting loops, stripped `<think>` tags, and added `looksLikeScratchpad()` detection so chain-of-thought/character-count dumps are rejected and automatically failed over to the next model instead of rendered to the user.
  - `components/OutputSection.tsx`: redesigned the **Output Format** switcher (`OUTPUT FORMAT` + balanced mobile grid: full-width `Cover Letter` row above `LinkedIn DM | Cold Email` and `Why Us? | Thank-You`), built dedicated outreach cards with format badges, `Regenerate` + `Copy` buttons, live LinkedIn DM `X / 300 characters` meter bar, auto-parsed email `Subject Line` box with 1-click `Copy Subject`, shimmer loading bars, and cache invalidation on job/company/resume change. Added **`Hide Prep`** in the Interview Prep card header next to `Copy All Q&A` plus a **`Collapse Prep ↑`** footer control.
  - Synchronized version metadata to `2.6.7` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.6 - remove hero tagline pill and move Resume Vault and BYOK Key to header menu

- **Date**: 2026-12-20
- **Summary**: remove the redundant `Editorial Studio · Factually Grounded` badge above the hero heading and relocate `Resume Vault` and `BYOK Key` into a cleaner home in the top-right header menu.
- **Changes**:
  - `components/Header.tsx`: added a **Workspace** section inside the top-right account/settings popover with dedicated, labeled rows for **Resume Vault** (saved base resumes + count badge) and **BYOK Key** (Groq/OpenRouter key + `Active`/`Optional` status pill).
  - `App.tsx`: removed `Editorial Studio · Factually Grounded`, moved `Resume Vault` and `BYOK Key` triggers into `<Header />`, kept the wide-desktop-only `Stacked / Split` layout toggle right-aligned on `xl:`, and tightened hero spacing (`mb-8 sm:mb-10`).
  - Synchronized version metadata to `2.6.6` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.5 - redesign StepProgressRail as single-row editorial stepper

- **Date**: 2026-12-20
- **Summary**: a single-row compact card design for the `Resume · Target Job · Manuscript · Track` progress rail above the Synthesis Engine card.
- **Changes**:
  - `components/StepProgressRail.tsx`: replaced the mobile 2×2 boxed grid with a sleek single-row 4-column stepper card (numbered/checkmark node above concise label on mobile; full horizontal connected rail + `X/4 ready` counter on `sm:`/`lg:`) featuring a subtle animated bottom progress track (`amber → emerald`).
  - Synchronized version metadata to `2.6.5` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.4 - declutter mobile UI and redesign Tailored Application action deck

- **Date**: 2026-12-20
- **Summary**: the mobile layout felt congested — especially the **Tailored Application** action bar where 9 controls (`Save`, `Copy`, `Interview Prep`, `Focus`, unlabeled `PDF`/`DOCX`/`Regenerate` icons, `ZIP`, `Close`) were packed into a single small rectangle.
- **Changes**:
  - `components/OutputSection.tsx`: replaced the cramped single-pill action bar with a full-width, spacious grouped **Action Deck** (`Actions`: Save Draft, Copy Text, Interview Prep, Focus Mode; `Download & Export`: labeled PDF, DOCX, ZIP buttons; `Manage`: labeled Regenerate, Close draft buttons) with `min-h-[40px]` touch targets and clean 2-/3-column mobile grids; replaced clipped horizontal scrolling on outreach tabs and AI Rewrite chips with clearly wrapped, tappable pills (`min-h-[34–36px]`); increased manuscript outer padding and vertical rhythm; removed unused `IconButton` import.
  - `components/StepProgressRail.tsx`: switched mobile layout from clipped horizontal scroll to a clean, fully visible 2×2 grid (`min-h-[38px]` tap targets) while keeping the horizontal rail on `sm:`.
  - `App.tsx`: widened `ModeSelector` wrapper padding (`p-3.5 sm:p-5`), refined mobile `<main>` vertical padding (`py-7 sm:py-10`), and switched the bottom Archive Dock tab bar to an equal 2-column grid on mobile (`Saved Drafts` · `Tracker` / full title on `sm:`).
  - `components/UI.tsx`: stacked `Field` label and hint cleanly on narrow phones (`flex-col sm:flex-row`).
  - `components/Header.tsx`: constrained account dropdown width on narrow phones (`w-[min(19rem,calc(100vw-2rem))]`).
  - `components/ModeSelector.tsx`, `components/InputSection.tsx`, `components/AtsScoreCard.tsx`, `components/DraftsSection.tsx`, `components/TrackerSection.tsx`: increased mobile breathing room, standardized `min-h-[34–48px]` touch targets, structured `DraftsSection` actions in a 2-column grid on mobile, and wrapped `TrackerSection` status filters visibly instead of hiding them off-screen.
  - Synchronized version metadata to `2.6.4` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.3 - add LF .gitattributes and fix broken wasm-pack CI installer URL

- **Date**: 2026-12-20
- **Summary**: permanently prevent Windows CRLF vs Ubuntu CI line-ending drift and fix recurring CI failures. Inspecting GitHub Actions runs (`2.5.10`–`2.6.2`) showed `Typecheck, Test & Build` passing while `Build Rust WASM ATS Engine` failed on every run because `https://rustwasm.github.io/wasm-pack/installer/init-wasm-pack.sh` returned HTTP 404 (silently swallowed by `curl | sh` without `pipefail`, causing exit 127 on `wasm-pack build`).
- **Changes**:
  - `.gitattributes` (new): pinned all text files to LF (`* text=auto eol=lf`), kept binary asset rules, and converted the 10 CRLF/mixed local working-tree files to LF.
  - `.github/workflows/ci.yml`: switched `wasm-pack` install to the live official `https://wasm-bindgen.github.io/wasm-pack/installer/init.sh` with `set -euo pipefail` and an immediate `wasm-pack --version` sanity check.
  - Synchronized version metadata to `2.6.3` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.2 - UI polish revamp (focus mode, dock, progress rail, split-pane)

- **Date**: 2026-12-20
- **Summary**: ship all 5 UI-only editorial polish upgrades (no backend changes) in easy → hard order.
- **Changes**:
  - `index.css`, `components/AtsScoreCard.tsx`, `components/AnalyticsPanel.tsx`, `components/TrackerSection.tsx`, `components/DraftsSection.tsx`, `components/OutputSection.tsx`: added `.paper-grain` light-mode manuscript texture, `.skeleton-shimmer` pre-token loading skeleton bars, `.scroll-fade-x` mobile horizontal scroll edge masks (cleared at `sm:`), and `tabular-nums` alignment across scores, timers, counters, and analytics stats.
  - `components/OutputSection.tsx`: added distraction-free **Focus Reader** full-viewport modal overlay (`Focus` toolbar button, `Preview/Edit` switcher, `Copy`, `Escape` to exit, body scroll lock, single active editor DOM node) plus `splitPane` top-spacing support.
  - `App.tsx`, `components/DraftsSection.tsx`, `components/TrackerSection.tsx`: merged bottom sections into a unified tabbed **Archive Dock** (`Saved Drafts` · `Application Tracker & Analytics`) with `tabular-nums` count badges and `embedded` layout support.
  - `components/StepProgressRail.tsx` (new), `components/InputSection.tsx`, `App.tsx`: added clickable 4-step editorial progress rail (`01 Resume`, `02 Target Job`, `03 Manuscript`, `04 Track`) with live completion badges and smooth scroll anchors (`#resume-input-card`, `#job-input-card`, `#output-section`, `#archive-dock`).
  - `App.tsx`: added optional wide-desktop (`xl:`) **Stacked / Split** layout toggle persisted in `localStorage` (`covercraft_layout_mode`), widening `<main>` to `xl:max-w-[1440px]` with sticky live-streaming manuscript preview on the right.
  - Synchronized version metadata to `2.6.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.1 - split docx/mammoth vendor chunks and clean resumeExportService import warning

- **Date**: 2026-12-20
- **Summary**: resolve the two non-blocking Vite/Rollup build notices reported during `v2.6.0` verification (`docx` + `mammoth` combined at 849 kB, and mixed static/dynamic import of `services/resumeExportService.ts`).
- **Changes**:
  - `vite.config.ts`: split `docx` and `mammoth` into separate `manualChunks` so upload parsing and `.docx` export download independently with smaller chunks.
  - `services/packetExportService.ts`: switched `generateAtsResumePdfBlob` to a static import matching `components/InputSection.tsx`.
  - Synchronized version metadata to `2.6.1` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, and `PROJECT-INFO.md`.

### 2.6.0 - align responsive mobile and desktop UI across all new v2.5.10 features

- **Date**: 2026-12-20
- **Summary**: audit and align all new v2.5.10 options and controls dynamically across both mobile and desktop viewports.
- **Changes**:
  - `components/OutputSection.tsx`: centered/balanced mobile action bar (`hidden sm:block` dividers, styled `ZIP` badge), single-row horizontally scrollable outreach format tabs & AI rewrite strip on mobile, equal 3-column `Preview / Edit / Compare` grid, active-tab Copy support + LinkedIn DM `X / 300 chars` counter & copy button, tighter mobile padding (`p-3 sm:p-10 md:p-12`), and full-width mobile AI Coach CTA.
  - `components/AtsScoreCard.tsx`: separated `aiMode` (`single` vs `multi`) spinner state so `3 Angles` no longer spins `AI Tailor`, and organized Injector footer into a crisp 2-row responsive grid (`grid-cols-3` + full-stretch `Auto-Inject`).
  - `components/TrackerSection.tsx`: balanced full-width mobile header actions, single-row scrollable status filter strip, stacked mobile add-form buttons, and `flex-col sm:flex-row` card headers with `overflow-hidden`.
  - `components/ByokModal.tsx` & `components/ResumeVaultModal.tsx`: added `max-h-[88vh] overflow-y-auto` on `ByokModal`, `Escape` key closing on `ResumeVaultModal`, and responsive stacked persona rows.
  - `App.tsx`: standardized `min-h-[30px] whitespace-nowrap` utility pills in the hero top bar.
  - Synchronized version metadata to `2.6.0` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.10 - full-stack studio upgrade: ATS v2, verifier, editor/diff, CRM, vault, analytics, BYOK, PWA, Zod, CI

- **Date**: 2026-12-19
- **Summary**: implementing the entire brainstormed easy-to-hard roadmap across frontend, backend, data, stack, and CI/DX.
- **Changes**:
  - **Hygiene, CI & Build**: removed unused `@google/genai`, added `zod` and `jszip`, split heavy Vite vendor chunks (`pdf`, `docx`, `jspdf`, `jszip`), added scheduled daily AI model health probe (`.github/workflows/model-health.yml`, `scripts/check-models.mjs`), API self-containment validator (`scripts/bundle-api.mjs`), and Rust WASM CI build job (`crates/ats_engine/src/lib.rs` JSON interop fix + `.github/workflows/ci.yml`).
  - **ATS v2 & Language Parsers**: upgraded `services/atsEngine.ts` with 2–3 word phrase extraction, canonical synonym map, and section-weighted scoring; added `services/semanticMatcher.ts` (offline TF-IDF + char 4-gram cosine similarity + persona ranking) and `services/latexAst.ts` (balanced character-level LaTeX tokenizer & AST renderer).
  - **Backend AI & Validation**: added `server/schemas.ts` (Zod v4 schemas), `server/logger.ts` (privacy-safe JSON telemetry + optional Axiom hook), and extended self-contained `api/openrouter.ts` with 3-angle `suggest-bullet` (`multi: true`), `rewrite`, `interview-prep`, `outreach`, BYOK headers, and structured telemetry.
  - **Frontend Studio Upgrades**: updated `components/OutputSection.tsx` (Preview/Edit/Compare Diff tabs, inline AI rewrite toolbar, automated `factualityVerifier.ts` claim cross-checks, LinkedIn DM / Cold Email / Why Us / Thank-You outreach tabs, AI Interview Coach + mock scratchpad, one-click Application Packet `.zip` via `services/packetExportService.ts`, `aria-live` accessibility); updated `components/AtsScoreCard.tsx` (semantic fit chip + 3-angle AI Tailor); added `Cmd/Ctrl+Enter` and `Cmd/Ctrl+S` shortcuts in `App.tsx`.
  - **Data, Vault, Analytics, Sync, BYOK & PWA**: added `services/appDb.ts` (IndexedDB + `localStorage` fallback + CSV export), `components/TrackerSection.tsx`, `components/AnalyticsPanel.tsx`, `components/ResumeVaultModal.tsx`, `components/ByokModal.tsx` (`services/byok.ts`), `services/cloudSync.ts` + `docs/supabase-schema.sql`, `docs/microservices/README.md`, and offline PWA shell (`public/manifest.webmanifest`, `public/sw.js`).
  - **Tests**: added `test/v2510Features.test.ts` covering all new modules.
  - Synchronized version metadata to `2.5.10` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.9 - sync README.md, PROJECT-INFO.md, and HANDOFF.md with final model routing and assets

- **Date**: 2026-12-08
- **Summary**: final documentation audit before project handoff/completion uncovered stale Groq model names (`llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) and old `og-image.png` references in `README.md` and `PROJECT-INFO.md`, plus `v2.5.6`–`v2.5.8` summaries missing from `HANDOFF.md`.
- **Changes**:
  - `README.md` & `PROJECT-INFO.md`: updated Groq/OpenRouter model routing tables (`qwen/qwen3.8-27b`, `openai/gpt-oss-120b`, `nvidia/nemotron-3.5-lightning:free`), test suite count (`64 tests across 8 suites`), and `public/og-image.jpg` asset reference.
  - `HANDOFF.md`: updated to `v2.5.9`, including `v2.5.6`–`v2.5.8` persistence/OG updates and `v2.5.7` 64/64 CI pass status.
  - Synchronized version metadata to `2.5.9` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.8 - compress social preview to 100KB JPEG (og-image.jpg) for WhatsApp compatibility

- **Date**: 2026-12-06
- **Summary**: WhatsApp only displayed a text-based link preview without the image.
- **Root Cause**: the `1200x630` lossless `public/og-image.png` was `1.11 MB` (`1,111,127` bytes), exceeding WhatsApp's ~300–600 KB thumbnail limit, causing WhatsApp's link preview crawler to drop the image.
- **Changes**:
  - `public/og-image.jpg` (and `artifacts/og-image-v2.5.8.jpg`): exported as a `1200x630` quality-88 JPEG (`102,861` bytes / ~100 KB), well below WhatsApp's threshold, and removed the oversized `public/og-image.png`.
  - `index.html`: updated `og:image`, `og:image:secure_url`, `og:image:type` (`image/jpeg`), `twitter:image`, and `apple-touch-icon` to `https://coverltr.vercel.app/og-image.jpg?v=2.5.8`.
  - Synchronized version metadata to `2.5.8` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.7 - update og-image.png and social meta tags for WhatsApp, X, LinkedIn, and Instagram

- **Date**: 2026-12-06
- **Summary**: updating OpenGraph/Twitter social preview images and meta tags so WhatsApp, X/Twitter, LinkedIn, and Instagram show CoverCraft Studio's current obsidian/bronze editorial branding instead of the legacy v1 purple preview.
- **Changes**:
  - `public/og-image.png` (and `artifacts/og-image-v2.5.7.png`): replaced legacy purple preview with a crisp `1200x630` dark-obsidian & warm-bronze editorial preview featuring the dual-tone `CC` squircle, `"Craft a cover letter that commands attention."` headline, and feature pills.
  - `index.html`: updated `title`, `description`, `og:*` (`og:image:secure_url`, `og:image:width`, `og:image:height`, `og:image:type`, `og:image:alt`, `og:locale`), `twitter:*`, `theme-color`, `apple-touch-icon`, and cache-busted `?v=2.5.7` image URLs so social crawlers refresh immediately.
  - Verified full gates (`bun run typecheck`, `bun test`, `npm run build`) pass cleanly.
  - Synchronized version metadata to `2.5.7` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.6 - harden multi-draft localStorage import, atomic delete, and quota pruning

- **Date**: 2026-12-06
- **Summary**: multi-draft offline persistence issues; audit uncovered unpersisted JSON imports, non-atomic draft deletion, and quota recovery skipping pruning when 5 or fewer drafts existed.
- **Changes**:
  - `services/draftStorage.ts`: added atomic `deleteDraftItem(draftId)` reading current `localStorage` before filtering/persisting, and updated `persistDrafts()` quota recovery to incrementally prune oldest drafts whenever `drafts.length > 1`.
  - `App.tsx`: persisted imported drafts in `onImportDrafts`, switched `handleDeleteDraft` to `deleteDraftItem`, and routed save storage errors to `storageNotice` instead of `error` so the active cover letter never gets hidden.
  - Synchronized version metadata to `2.5.6` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.5 - add HANDOFF.md summarizing recent work and current project standing

- **Date**: 2026-12-06
- **Summary**: a concise handoff file (`HANDOFF.md`) for migrating to another maintainers or harness, documenting the past week's work (`v2.4.1`–`v2.5.4`), active provider setup, and mandatory repository rules.
- **Changes**:
  - `HANDOFF.md`: created maintainer/harness migration handoff guide in repo root.
  - Synchronized version metadata to `2.5.5` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.4 - lock GoogleButton GIS theme to filled_black to prevent font shift on theme toggle

- **Date**: 2026-11-30
- **Summary**: user clarified that the slight font shift on light/dark toggle occurred specifically on the `"Sign in with Google"` button text.
- **Root Cause**: Switching `theme` between `outline` and `filled_black` caused `@react-oauth/google` to re-run `renderButton()` and re-create the Google GIS iframe, briefly flashing and changing font weight/rendering inside the iframe.
- **Changes**:
  - `components/GoogleButton.tsx`: removed the dynamic `isDark` observer and locked `theme="filled_black"` with a subtle `ring-1` border so toggling Light/Dark never re-renders the Google iframe or shifts the `"Sign in with Google"` text font.
  - Synchronized version metadata to `2.5.4` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.3 - stabilize font antialiasing and load true Source Serif 4 italic across light and dark mode

- **Date**: 2026-11-29
- **Summary**: user noticed text fonts shifting slightly in thickness/appearance when toggling between light and dark mode.
- **Changes**:
  - `index.html`: loaded the true italic weight (`1,8..60,400`) for `Source Serif 4` so italic editorial headings (`commands attention.`) do not rely on browser-synthesized oblique rendering.
  - `index.css`: applied `-webkit-font-smoothing: antialiased` and `-moz-osx-font-smoothing: grayscale` consistently across `html, body` so the View Transition ripple does not snap between subpixel and grayscale antialiasing across light/dark switches.
  - Synchronized version metadata to `2.5.3` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.2 - fix white iframe backdrop around Google Sign-In button in dark mode

- **Date**: 2026-11-29
- **Summary**: a screenshot showing a white rectangular box around the dark `"Sign in with Google"` GIS iframe button in dark mode.
- **Root Cause**: `index.css` sets `color-scheme: dark` on `html.dark`, while Google's cross-origin GIS button iframe uses `color-scheme: light`; Chromium paints an opaque white backdrop behind cross-origin iframes whose `color-scheme` mismatches the parent container.
- **Changes**:
  - `components/GoogleButton.tsx`: set `style={{ colorScheme: 'light' }}` on the `<GoogleLogin>` container so Chromium keeps the iframe background transparent, and wrapped the pill button in `rounded-full overflow-hidden inline-flex`.
  - Synchronized version metadata to `2.5.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.1 - fix escaped-space regex in extractCleanTextFromLatex to pass all 64 CI tests

- **Date**: 2026-11-29
- **Summary**: GitHub Actions CI #54 (`Typecheck, Test & Build`) failed on `test/resumeCleaner.test.ts` (`assert.ok(!text.includes('\\'))`).
- **Root Cause**: In `services/resumeExportService.ts` (`extractCleanTextFromLatex`), `.replace(/\\(?=[ \t\n])/g, ' ')` matched the second backslash of a `\\ ` LaTeX line break, leaving a single orphan `\` that bypassed the subsequent `\\\\` line-break replacement.
- **Changes**:
  - `services/resumeExportService.ts`: updated the escaped-space regex to `/(?<!\\)\\(?=[ \t\n])/g` so `\\` line breaks remain intact until the tabular line-break step.
  - Verified full CI gate locally: `bun run typecheck`, `bun test` (64 pass, 0 fail across 8 files), and `npm run build` all pass cleanly.
  - Synchronized version metadata to `2.5.1` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.5.0 - fix typescript build errors in api/openrouter.ts and AtsScoreCard.tsx

- **Date**: 2026-11-29
- **Summary**: Vercel production build (`npm run build`, running `tsc --noEmit && vite build`) exited with code 2 starting at commit `03e6892` (`2.4.6`).
- **Root Cause**:
  1. `api/openrouter.ts` had two stray closing braces (`}` at lines 627–628) left after `callProviderJson`, causing `TS1128: Declaration or statement expected`.
  2. `components/AtsScoreCard.tsx` referenced `phrasingOptions` instead of `buildVariedPhrasingOptions(selectedKeyword)` in `handleAiTailor`'s fallback catch block, causing `TS2304: Cannot find name 'phrasingOptions'`.
- **Changes**:
  - `api/openrouter.ts`: removed the two stray closing braces after `callProviderJson`.
  - `components/AtsScoreCard.tsx`: computed `const options = buildVariedPhrasingOptions(selectedKeyword)` inside `handleAiTailor`'s catch block.
  - Verified full `npm run build` (`tsc --noEmit && vite build`) passes cleanly with exit code 0.
  - Synchronized version metadata to `2.5.0` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.10 - switch GoogleButton to FedCM native sign-in and harden UpdateNotification cache-busting

- **Date**: 2026-11-29
- **Summary**: that clicking Sign in on Android (Chrome/Edge/Brave) still opened the legacy OAuth popup window and asked whether the update-available toast had been removed.
- **Changes**:
  - `components/GoogleButton.tsx`: replaced `useGoogleLogin` (OAuth2 popup flow) with `<GoogleLogin use_fedcm_for_button={true} use_fedcm_for_prompt={true} ... />` with automatic light/dark theme sync (`outline` / `filled_black`), so tapping Sign in triggers Chrome's native FedCM bottom-sheet / center card instead of opening a separate popup window/tab.
  - `vercel.json`: added explicit `Cache-Control: no-cache, no-store, must-revalidate` headers on `/version.json` and `/index.html` so edge/browser caches never hide new deployments from `UpdateNotification`.
  - `components/UpdateNotification.tsx`: confirmed active toast rendering, added pre-reload cache refresh (`fetch(..., { cache: 'reload' })`) on `"Refresh to Update"`, and centered mobile layout (`left-4 right-4 sm:left-auto`).
  - Synchronized version metadata to `2.4.10` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.9 - restore warm bronze-brown accent color to hero "commands attention." text

- **Date**: 2026-11-29
- **Summary**: restoring the warm brownish accent color to the `"commands attention."` hero headline phrase below the header.
- **Changes**:
  - `App.tsx`: updated `<em className="font-serif italic font-normal text-accent-700 dark:text-accent-400">commands attention.</em>` using the repository's warm bronze/cognac `--color-accent` tokens (`#875d33` light / `#cfae77` dark).
  - Synchronized version metadata to `2.4.9` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.8 - add google one tap and chrome fedcm native sign-in prompt

- **Date**: 2026-11-29
- **Summary**: add the modern Chrome browser-native Google One Tap / FedCM sign-in card seen on major websites (1-tap sign-in without opening a separate popup window).
- **Changes**:
  - `services/auth.tsx`: integrated `useGoogleOneTapLogin` from `@react-oauth/google` with `use_fedcm_for_prompt: true` inside `GoogleAuthInner` (active only when unauthenticated and initialized), feeding signed Google ID tokens directly into `handleCredential` while preserving `GoogleButton` as fallback.
  - Synchronized version metadata to `2.4.8` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.7 - verify free models across groq and openrouter and prioritize high-availability nemotron tier

- **Date**: 2026-11-29
- **Summary**: verification that configured AI models are genuinely free and active; live API tests confirmed OpenRouter pricing metadata (`prompt: 0, completion: 0`) and revealed upstream rate-limiting (`429`) on shared Google Gemma pools.
- **Changes**:
  - Live API validation performed across all candidates: verified `nvidia/nemotron-3.5-lightning:free` ($0.00, 200 in 548ms), `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` ($0.00, 200 in 720ms), `openrouter/free` ($0.00, 200 in 1092ms), Groq `qwen/qwen3.8-27b` (free tier, 200 in 370ms), and Groq `openai/gpt-oss-120b` (free tier, 200 in 923ms).
  - `api/openrouter.ts` & `server/prompts.ts`: prioritized `nvidia/nemotron-3.5-lightning:free` at the top of the OpenRouter fallback chain and as default for `Standard` / `Search Grounding` to eliminate latency wasted on upstream Google Gemma 429 retries.
  - Synchronized version metadata to `2.4.7` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.6 - fix ai tailor bullet synthesis routing, model fallback chain, and token budget

- **Date**: 2026-11-29
- **Summary**: HTTP 502 ("AI generation service is temporarily unavailable") when clicking "AI Tailor" in the AtsScoreCard Alignment Injector for missing keywords.
- **Root Cause**:
  1. Groq formatting and bullet models targeted deprecated `llama-3.1-8b-instant` and `llama-3.3-70b-versatile`, which returned HTTP 404 (`model_not_found`) on Groq.
  2. For OpenRouter fallback (`nvidia/nemotron-3.5-lightning:free`), `max_tokens: 180` was exhausted by default reasoning tokens, truncating before completion (`content: null`), triggering 502 empty response.
  3. Strict grounding instructions previously commanded models never to invent or connect words not already present in the resume, which caused reasoning models to refuse or fail when tailoring missing keywords.
- **Changes**:
  - `api/openrouter.ts`:
    - Updated active Groq model routing to `qwen/qwen3.8-27b` (sub-second inference ~550ms) with fallback to `openai/gpt-oss-120b`.
    - Removed defunct models from Groq and OpenRouter candidate pools.
    - Added `reasoning: { effort: 'none' }` for fast non-reasoning endpoints on Nemotron to guarantee immediate completion without consuming tokens on reasoning chains.
    - Increased `suggest-bullet` token budget from 180 to 600 tokens and added multi-strategy reasoning text extraction fallback if `content` is ever empty.
    - Updated `buildBulletSuggestionPrompt` to guide natural integration of missing ATS keywords into candidate background while maintaining prompt isolation and anti-hallucination boundaries.
  - `server/prompts.ts`: synchronized Groq/OpenRouter models and bullet prompt contracts for unit testing.
  - `components/AtsScoreCard.tsx`: enhanced `handleAiTailor` with automatic fallback to domain-classified phrasing so the user is never blocked even if third-party LLM endpoints experience brief outages.
  - Synchronized version metadata to `2.4.6` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

- **Date**: 2026-11-29
- **Summary**: user provided their reference `.tex` and `.pdf` resume and requested (1) calibrating PDF and `.tex` exports to match their exact executive layout, and (2) supporting AI-synthesized and varied non-repetitive phrasing for missing ATS keywords.
- **Changes**:
  - `services/resumeExportService.ts`: calibrated `compileLatexSourceToPdf`, `compilePlainTextToPdf`, and `generateLatexFromResumeText` to the exact reference Charter / Slate-Navy template (`0.5in`/36pt margins, `22pt` centered name, deep navy `RGB(25,45,70)` headers + `0.9pt` rules, balanced-brace parsing fixing `\MakeUppercase` & clickable `\resumeProjectHeading{\href{...}{...}}`, regular dates / italic company+location rows, full-italic `Technologies:` lines, `R²` superscript support).
  - `api/openrouter.ts` & `server/prompts.ts` & `services/geminiService.ts`: added fast XML-isolated `suggest-bullet` endpoint & client helper (`suggestKeywordBullet`) using Groq LPU / OpenRouter free tier with strict factual grounding.
  - `components/AtsScoreCard.tsx`: replaced static 2-line template with a domain-classified multi-variant phrase bank (`Cycle Style`), fast `AI Tailor` synthesis button, and inline editable textarea before injection.
  - `test/openrouter.test.ts`: added unit tests for `validateBulletSuggestionPayload` and `buildBulletSuggestionPrompt`.
  - Synchronized version metadata to `2.4.5` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.4 - polish latex text extraction to eliminate spacing gaps, nested href artifacts, and stray escapes

- **Date**: 2026-11-29
- **Summary**: user checked `.tex` upload formatting in the resume textbox and asked whether stray spaces and special characters (`$`, `%`, `&`, backslashes) were cleanly stripped; code review uncovered double-newline padding after every line in the final contact assembly, single-pass `\href` failing on `\underline` labels, and unstripped spacing escapes (`\,`, `\ `).
- **Changes**:
  - `services/resumeExportService.ts`: preserved single-line bullet spacing below the consolidated contact header, moved `\href`/`\url` inside the 8-pass unwrap loop, normalized single-char LaTeX spacing escapes (`\,`, `\;`, `\:`, `\ `), `\slash`, `\textbackslash`, and math-mode delimiters while keeping literal `\&`, `\%`, `\$` protected.
  - `test/resumeCleaner.test.ts`: added `extractCleanTextFromLatex` test verifying removal of `RGB`, `$|$`, nested `\href{\underline}`, `\%` / `\$` preservation, and tight bullet spacing.
  - Synchronized version metadata to `2.4.4` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.3 - fix inline uppercase resume header parsing, add atomic/instruction tests, and sync all docs

- **Date**: 2026-11-28
- **Summary**: verification gates surfaced 1 failing test in `test/resumeCleaner.test.ts` (`cleanCrampedResumeText` failed to split inline ALL-CAPS section headings); user also requested full repo organization checks, Vercel `GROQ_API_KEY` verification, and comprehensive updates across all documentation files.
- **Changes**:
  - `services/resumeCleaner.ts`: updated `cleanCrampedResumeText` with a two-pass regex separating line-start case-insensitive section headings and inline ALL-CAPS section headings without splitting mixed-case prose (`62/62` tests now pass).
  - `test/draftStorage.test.ts` & `test/openrouter.test.ts`: added unit tests for atomic `saveDraftItem()` multi-draft persistence and `customInstructions` validation/length limits.
  - `.gitignore`: added Rust `target/` build directory exclusion to prevent accidental large build artifact commits.
  - `docs/README.md`: added directory index clarifying `assets/`, `bugs-and-fixes/`, and `sandbox-browser/` vs `scripts/inspect-ui.cjs`.
  - `README.md` & `PROJECT-INFO.md`: updated architecture diagrams, model routing tables (Groq LPU + OpenRouter `:free` + SSE streaming), security specs (`vercel.json`, strict OAuth audience checks), repo file map (`package-lock.json`, `vercel.json`), test suite count (`62` tests), and portfolio bullets to match `v2.4.3`.
  - Synchronized version metadata to `2.4.3` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.2 - fix local draft saving so multiple drafts persist reliably across saves and tabs

- **Date**: 2026-11-28
- **Summary**: that after saving the first draft locally, subsequent drafts were not persisting properly.
- **Changes**:
  - `services/draftStorage.ts`: added `saveDraftItem()` to atomically read the latest persisted drafts from `localStorage`, prepend and deduplicate the new draft, persist, and return the authoritative list.
  - `App.tsx`: switched `handleSaveDraft` to `saveDraftItem()` with a safe fallback ID generator when `crypto.randomUUID()` is unavailable, added a `storage` event listener for multi-tab draft sync, and returned a boolean save status.
  - `components/OutputSection.tsx`: only display the `Saved` checkmark when `onSave()` succeeds and reset `saved` state when `coverLetter` changes.
  - Synchronized version metadata to `2.4.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.1 - remove internal model parameters and provider names from UI copy

- **Date**: 2026-11-28
- **Summary**: removing internal model names, parameter counts, and provider details from user-facing UI surfaces such as the Synthesis Engine and privacy/telemetry badges.
- **Changes**:
  - `components/ModeSelector.tsx`: removed model badge pills and provider/parameter references (`GPT-OSS 120B`, `Gemma`, `Nemotron`, `Llama`, `Groq LPU`, `MoE`), keeping clean capability-focused mode descriptions.
  - `components/InputSection.tsx`: removed `OpenRouter` provider reference from the Privacy & Trust Architecture notice.
  - `components/OutputSection.tsx`: simplified the latency badge to `⚡ Drafted in X.Xs` without exposing internal model identifiers.
  - Synchronized version metadata to `2.4.1` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.4.0 - refine dark mode background to clean neutral gray without brownish tint

- **Date**: 2026-11-28
- **Summary**: the dark mode background looked brownish and like an unfinished black-gray; replaced the `#0c0c0d` canvas, warm brown radial tint, and `stone-900` card fills with a clean, cohesive neutral dark gray palette.
- **Changes**:
  - `index.css` & `index.html`: updated `.dark .bg-ambient` to `#131518` with subtle neutral slate/white top glow, updated `.double-bezel-inner` to `dark:bg-zinc-900/95` with `dark:border-zinc-800/90`, and matched `body` dark background to `dark:bg-[#131518]`.
  - `App.tsx`: aligned workspace control strip and footer dark surfaces to `zinc-900` / `zinc-800`.
  - Synchronized version metadata to `2.4.0` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.10 - add groq gpt-oss-120b + sse streaming, fix duplicate ts symbol, and harden security

- **Date**: 2026-11-28
- **Summary**: full codebase audit identified 2-minute generation latency (heavy 550B/VL models without timeouts or streaming), a TypeScript duplicate function error in `resumeExportService.ts`, manual `.tex` textarea edit desync, UI model label mismatch, unhandled clipboard rejections, and missing security headers.
- **Changes**:
  - `api/openrouter.ts` & `server/prompts.ts`: integrated Groq LPU free-tier routing (`openai/gpt-oss-120b` with `reasoning_effort`, `llama-3.1-8b-instant`, `llama-3.3-70b-versatile`) with fast OpenRouter `:free` fallback (`google/gemma-4-26b-a4b-it:free`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `qwen/qwen3.8-27b:free`, `openrouter/free`), 18s `AbortController` timeouts, `max_tokens: 1200`, strict `aud` + `MAX_COMPANY_NAME_LENGTH` + `MAX_CUSTOM_INSTRUCTIONS_LENGTH` validation, and live SSE streaming (`stream: true`).
  - `services/geminiService.ts`, `App.tsx`, `components/InputSection.tsx`, `components/OutputSection.tsx`: wired live SSE token streaming, optional Custom Instructions input, model latency telemetry pill, cover letter ATS keyword alignment badge, manual resume edit sync (`rawLatexSource` reset on textarea edit), and safe `try/catch` clipboard writes.
  - `services/resumeExportService.ts`: removed duplicate `AtsResumePdfOptions` and `escapeRegex` declarations blocking TypeScript builds.
  - `components/ModeSelector.tsx`: synchronized UI model labels to match the new Groq + OpenRouter routing.
  - `vercel.json` & `.env.example`: added security headers, serverless `maxDuration` configuration, and `GROQ_API_KEY` documentation.
  - `test/openrouter.test.ts`: updated `Thinking Mode` model assertion to `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`.
  - Synchronized version metadata to `2.3.10` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.9 - implement fast in-browser overleaf latex to vector pdf compiler

- **Date**: 2026-11-15
- **Summary**: the complete Overleaf compilation process for LaTeX (.tex) resumes to PDF in the fastest, most lightweight manner possible without heavyweight server round-trips or 25MB external WASM binaries, with clickable contact links, 2-column alignments, vector rules, and guaranteed 1-page fit.
- **Changes**:
  - `services/resumeExportService.ts`: implemented `compileLatexSourceToPdf` and `compilePlainTextToPdf` in-browser LaTeX parser and typesetter: parses LaTeX AST commands (`\Huge`, `\scshape`, `\href`, `\resumeSubheading`, `\resumeProjectHeading`, `\resumeItem`, `\section`), generates clickable PDF hyperlink annotations (`textWithLink`), centers header and formats dual-column roles/dates, calculates multi-line hanging indents, and enforces compact vertical spacing to guarantee 1-page fit in sub-30ms execution.
  - `components/InputSection.tsx`: wired `handleExportAtsPdf` to pass `rawLatexSource` directly to `downloadAtsResumePdf`; added dynamic button labeling ("Export Overleaf PDF" when LaTeX is loaded, "Export ATS PDF" otherwise).
  - Synchronized version metadata to `2.3.9` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.8 - document rust systems and latex vector pdf architectures across project sheets

- **Date**: 2026-11-15
- **Summary**: a complete documentation audit to post the project as completed, adding dedicated separate lines and sections for all three Rust implementations, the interactive AST keyword auto-injection loop, LaTeX (.tex) ingestion/export, and the single-page Overleaf vector ATS PDF typesetter in `PROJECT-INFO.md` and `README.md`.
- **Changes**:
  - `PROJECT-INFO.md`: added dedicated separate entries in tech stack table and directory map for `interviewPrepService.ts` and `resumeExportService.ts`; authored dedicated architectural subsections 5.11 (Rust AST Resume Keyword Auto-Injection & Recalibration), 5.12 (Bi-Directional LaTeX Ingestion, Sanitization & Export), 5.13 (Overleaf-Calibrated Single-Page ATS PDF Typesetter), and 5.14 (STAR Interview Alignment Engine); updated feature-to-mechanism translations and social post blueprints.
  - `README.md`: added distinct feature cards and architectural specifications for the Rust AST keyword auto-injection loop, Overleaf single-page ATS PDF generation, LaTeX bi-directional pipeline, and interview prep engine.
  - Synchronized version metadata to `2.3.8` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.7 - sanitize latex text extraction and calibrate single-page overleaf ats pdf layout

- **Date**: 2026-11-15
- **Summary**: LaTeX upload text issues (orphan `$ $`, missing roles, truncated `98\` percentage from comment stripping, `\ ` in place of `&`, and `—` dividers) and requested that the generated ATS PDF match their authentic Overleaf LaTeX resume on a single page.
- **Changes**:
  - `services/resumeExportService.ts`: overhauled `extractCleanTextFromLatex` with multi-pass font macro unwrapping to prevent broken nested braces in `\resumeSubheading` and `\resumeProjectHeading`, negative lookbehind comment removal to preserve literal `\%`, sentinel token protection for `\&` against tabular ampersands, math-mode symbol transformation (`$|$`, `$\vert$`, `$\cdot$`) into clean ` · ` bullets, and automatic top contact block consolidation into a single clean line.
  - `services/resumeExportService.ts`: calibrated `generateAtsResumePdfBlob` with 32pt margins, 9.5pt/11.5pt proportional leading, single-line centered contact row, dynamic width left/right subheading clipping, hanging-indent bold skill category bullets, and compact vertical budgeting so comprehensive resumes fit cleanly on a single page matching Overleaf.
  - `services/resumeCleaner.ts`: restricted section header detection to start-of-line boundaries (`(^|\n)\s*`) to prevent splitting inside phrases like "Programming Languages", protected contact separator bullets in email/link line breakers, and stripped orphan divider dashes.
  - Synchronized version metadata to `2.3.7` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.6 - fix google sign-in button hover contrast and invalid color classes in dark mode

- **Date**: 2026-11-15
- **Summary**: a screenshot showing that hovering over "Continue with Google" in dark mode turned the button background bright white while keeping the text white, rendering the label unreadable due to an invalid Tailwind color class (`stone-750`) falling back to light mode hover.
- **Changes**:
  - `components/GoogleButton.tsx`: replaced non-existent Tailwind class `dark:hover:bg-stone-750` with standard `dark:hover:bg-stone-700`, enhanced hover contrast with `hover:text-stone-950 dark:hover:text-white` and `dark:hover:border-stone-600`.
  - `components/OutputSection.tsx`: cleaned up non-standard `dark:bg-amber-850` and `dark:hover:bg-amber-750` in the "Copy All Q&A" button to standard `dark:bg-amber-900/60 dark:hover:bg-amber-800/80 dark:hover:text-amber-50`.
  - Synchronized version metadata to `2.3.6` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.5 - format ats pdf export with solid divider lines, centered headers, and clean bullet dot alignment

- **Date**: 2026-11-15
- **Summary**: their actual LaTeX resume screenshot to demonstrate missing formatting in the exported ATS PDF (missing divider rules, bold headings, dual-column alignments, bullet spacing) and noted that injected lines were formatted with hyphens instead of dots and placed in summary rather than experience.
- **Changes**:
  - `services/resumeCleaner.ts`: updated `injectPhraseIntoResume` to format bullet items with standardized dots (`• `), ensure trailing periods (`.`), and inject directly under the primary job role in `PROFESSIONAL EXPERIENCE`.
  - `services/resumeExportService.ts`: overhauled `generateAtsResumePdfBlob` to typeset full Overleaf/LaTeX layout (centered 20pt bold candidate name, centered contact row, bold section titles with full-width horizontal divider rules, dual-column subheadings with left-aligned titles and right-aligned dates, bold category prefixes for technical skills, and hanging indent dot bullets); updated `injectIntoLatexSource` to support `\resumeItemListStart` and insert `\resumeItem{...}` under experience.
  - Synchronized version metadata to `2.3.5` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.4 - sanitize latex resume text extraction to eliminate preamble macros and rgb definitions

- **Date**: 2026-11-15
- **Summary**: that uploaded LaTeX (.tex) files leaked raw preamble markup, color numbers, and `rgb` definitions into the resume text box instead of presenting clean readable text like PDF uploads.
- **Changes**:
  - `services/resumeExportService.ts`: implemented `extractCleanTextFromLatex` with document body isolation (stripping all preamble macros before `\begin{document}`), color command removal (`\definecolor`, `\color[rgb]`), multi-argument CV macro unwrapping (`\resumeSubheading`, `\cventry`), and clean bullet point extraction while preserving the unadulterated raw `.tex` source in memory.
  - `components/InputSection.tsx`: integrated `extractCleanTextFromLatex` into the `.tex` upload parser for human-readable plain text display.
  - Synchronized version metadata to `2.3.4` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.3 - implement active injected lines strip, latex upload and export, and ats resume pdf download

- **Date**: 2026-11-15
- **Summary**: interactive visualization and deletion of injected lines via a dedicated badge strip, full support for uploading and downloading LaTeX (.tex) resumes, and direct export of updated resumes as ATS-compliant vector PDFs.
- **Changes**:
  - `services/resumeExportService.ts`: implemented ATS resume PDF generator adhering to strict 1-column linear ATS guidelines (bold headers, clean typography, 0.75" margins), along with LaTeX (.tex) resume generation and injection utilities.
  - `components/InputSection.tsx`: integrated "Active Injected Lines" strip right below the resume box with per-item remove and remove-all actions; supported .tex file uploads and raw LaTeX state preservation; added responsive "Export ATS PDF" and "Export .tex (LaTeX)" export island.
  - `components/AtsScoreCard.tsx`: updated `onInjectPhrase` callback signature to forward both keyword and phrase.
  - Synchronized version metadata to `2.3.3` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.2 - add one-click auto-inject for missing ats keywords into resume

- **Date**: 2026-11-15
- **Summary**: direct automatic injection of suggested STAR achievement lines for missing keywords into the resume rather than requiring manual copy-pasting.
- **Changes**:
  - `services/resumeCleaner.ts`: added `injectPhraseIntoResume` function that locates the candidate's Experience or Skills section and inserts the structured STAR bullet point without altering surrounding text.
  - `components/AtsScoreCard.tsx`: added `onInjectPhrase` callback prop, `injectedKeyword` state, and an interactive primary "Auto-Inject into Resume" button with instant checkmark feedback that automatically triggers the Rust AST re-analysis.
  - `components/InputSection.tsx`: implemented `handleInjectPhrase` and passed it down to `AtsScoreCard`.
  - Synchronized version metadata to `2.3.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.1 - polish mobile responsive layout and alignment for rust ast engine and keyword inspector

- **Date**: 2026-11-15
- **Summary**: that on mobile screen sizes the "Rust AST Engine" badge, score box, and "Inspect Keywords / Collapse" button looked unfinished and out of place.
- **Changes**:
  - `components/icons.tsx`: added lightweight SVG `ChevronDownIcon` with rotation transform support.
  - `components/AtsScoreCard.tsx`: redesigned the card header for mobile and desktop screens with an eyebrow status row featuring a pill-styled `⚡ Rust AST Engine` badge pinned to the right; paired the score badge and "Inspect Keywords / Collapse" button into a balanced, full-width responsive action island on mobile with matching `rounded-xl` radii and an animated chevron toggle; improved missing keywords responsive wrapping and alignment injector drawer styling.
  - Synchronized version metadata to `2.3.1` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.3.0 - revert dynamic auto-format button to keep upload and auto-format always visible

- **Date**: 2026-11-15
- **Summary**: reverted commit `2.2.10` per user request to keep both "Upload Doc" and "Auto-Format" buttons consistently visible side-by-side in Input 01.
- **Changes**:
  - `components/InputSection.tsx`: restored persistent side-by-side rendering of both "Upload Doc" and "Auto-Format" buttons regardless of textarea text presence.
  - Synchronized version metadata to `2.3.0` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.10 - show auto-format button dynamically only when resume text exists

- **Date**: 2026-11-15
- **Summary**: user noted that clicking "Auto-Format" when no text is present prompted for an upload file anyway; requested dynamically showing "Auto-Format" only once text is present, keeping "Upload Doc" as the primary file entry point.
- **Changes**:
  - `components/InputSection.tsx`: rendered "Upload Doc" as the primary import action when the resume textarea is empty; conditionally rendered the "Auto-Format" (or "AI Format" when signed in) button with warm accent styling and entrance animation only when `resume.trim()` contains text; simplified `handleFileClick` and `processFile` to directly load extracted and heuristically formatted text without redundant secondary prompts.
  - Synchronized version metadata to `2.2.10` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.9 - decouple loaded draft company name from input 02

- **Date**: 2026-11-15
- **Summary**: that loading and closing drafts automatically populated/saved the draft's company name into Input 02's target company field.
- **Changes**:
  - `App.tsx`: added dedicated `loadedDraftCompanyName` state to isolate a loaded draft's title/metadata from the active `companyName` input in Input 02; updated `handleLoadDraft` to preserve the user's Input 02 contents intact without overwriting; updated `handleCloseDraft` and `handleGenerate` to reset loaded draft state; forwarded effective display company name to `OutputSection`.
  - Synchronized version metadata to `2.2.9` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.8 - add close draft action to unload active letters

- **Date**: 2026-11-15
- **Summary**: user noted there was no option to close or unload a locally loaded draft from the studio preview.
- **Changes**:
  - `components/icons.tsx`: added `CloseIcon` SVG component.
  - `components/OutputSection.tsx`: added `onClose` prop and an editorial "Close draft" button in the action island, cleanly resetting the studio back to the empty Document Studio state.
  - `App.tsx`: added `handleCloseDraft` callback and passed to `OutputSection`.
  - Synchronized version metadata to `2.2.8` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.7 - implement interactive ATS keyword injector, interview prep generator, archive backup, and privacy styling

- **Date**: 2026-11-15
- **Summary**: features 1 (interactive ATS keyword injector), 3 (interview talking points generator), and 5 (local drafts archive JSON export/import), along with distinct color differentiation for the privacy and trust statement card.
- **Changes**:
  - `components/InputSection.tsx`: updated the Privacy & Trust Architecture card with a distinct sea-glass/teal architectural border (`border-teal-200/70 dark:border-teal-900/50`), lock icon badge (`bg-teal-100/80 text-teal-700`), and heading (`text-teal-900 dark:text-teal-200`).
  - `components/AtsScoreCard.tsx`: transformed missing keyword chips into interactive buttons triggering an inline Alignment Injector card with contextual STAR phrasing and instant copy feedback.
  - `services/interviewPrepService.ts` & `components/OutputSection.tsx`: built match-grounded interview prep generator producing 5 targeted interview questions with structured STAR talking points (Situation, Action, Result) derived from verified candidate accomplishments; added expandable accordion UI and "Copy All Q&A" action.
  - `services/draftStorage.ts` & `components/DraftsSection.tsx`: implemented `exportDraftsBackup` and `importDraftsBackup` supporting timestamped JSON backup download, schema validation, deduplication, and file restore; added empty-state archive recovery.
  - `App.tsx`: wired `onImportDrafts` to state and forwarded resume/job context to `OutputSection`.
  - Synchronized version metadata to `2.2.7` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.6 - fix avatar circle dark mode contrast and background styling

- **Date**: 2026-11-15
- **Summary**: that the avatar circle looked full white in dark mode; resolved non-standard Tailwind color class (`dark:bg-stone-850`) and white popover avatar background (`dark:bg-stone-100`).
- **Changes**:
  - `components/Header.tsx`: updated navbar avatar circle button to use valid `dark:bg-stone-800` and `dark:hover:bg-stone-700` styling; corrected avatar icon text color to `text-stone-600 dark:text-stone-300`; fixed popover avatar fallback from `dark:bg-stone-100` to `dark:bg-stone-800 dark:text-stone-100`.
  - Synchronized version metadata to `2.2.6` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.5 - consolidate portfolio & posting guides into PROJECT-INFO.md and clean redundant docs

- **Date**: 2026-11-15
- **Summary**: deleting redundant standalone docs files (`docs/POSTING-GUIDE.md` and `docs/PORTFOLIO-FRAMING.md`) and consolidating all valuable information (launch templates, demo shot lists, mechanism translations, and language rules) directly into `PROJECT-INFO.md`.
- **Changes**:
  - `docs/POSTING-GUIDE.md` & `docs/PORTFOLIO-FRAMING.md`: deleted files.
  - `PROJECT-INFO.md`: integrated social launch blueprints (LinkedIn template, Twitter/X demo shot list & tweet copy), portfolio card blocks, feature-to-mechanism translation tables, messaging rules, and role-fit matrices directly into dedicated sections 10, 11, and 12; updated project file map.
  - `README.md`: cleaned up doc links to reference `PROJECT-INFO.md` as the unified source of truth.
  - Synchronized version metadata to `2.2.5` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.4 - elevate avatar icon with bespoke duotone executive styling

- **Date**: 2026-11-15
- **Summary**: a premium, professional icon style for the avatar icon in the header navbar.
- **Changes**:
  - `components/icons.tsx`: redesigned `UserIcon` with a bespoke duotone executive silhouette featuring translucent weighted torso geometry, sculpted head curvature, and tailored collar/lapel detailing.
  - `components/Header.tsx`: upgraded avatar button with subtle warm amber border hover states and refined icon sizing (`w-4.5 h-4.5`) in harmony with the CC monogram brand identity.
  - Synchronized version metadata to `2.2.4` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.3 - document Rust systems & WebAssembly implementations across showcase docs

- **Date**: 2026-11-15
- **Summary**: updating all necessary files and documentation to showcase CoverCraft as a completed project, with distinct lines and dedicated sections for all three Rust implementations (`crates/ats_engine`, `crates/fetch_url`, and `crates/pdf_engine`).
- **Changes**:
  - `PROJECT-INFO.md`: added separate dedicated rows in tech stack for all 3 Rust engines; added section `5.10 Rust High-Performance SSRF Scraper Engine`; added section `8. Rust Systems & WebAssembly Engineering Suite (Deep Dive)` detailing ATS WASM, PDF WASM, and Tokio SSRF engines; added Cargo compilation commands; added dedicated Rust resume bullets.
  - `README.md`: added distinct feature bullets for all 3 Rust crates; updated Stack table to include native Scraper Engine; added section `## Rust Systems & WebAssembly Architecture`.
  - `docs/POSTING-GUIDE.md`: updated LinkedIn and Twitter/X launch templates with dedicated lines for Rust WebAssembly & native systems engineering; updated test counts to 60 tests across 8 suites.
  - `docs/PORTFOLIO-FRAMING.md`: added distinct mechanism entries and resume bullets highlighting client-side Rust WASM AST tokenization and typographic vector PDF layout.
  - Synchronized version metadata to `2.2.3` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.2 - refine local verification summary note

- **Date**: 2026-11-15
- **Summary**: streamlined verification summary notes so reminders about local checks are included only when checks were skipped.
- **Changes**:
  - Synchronized version metadata to `2.2.2` across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `PROJECT-INFO.md`.

### 2.2.1 - fix dynamic WASM imports for TypeScript and calibrate ATS test assertions

- **Date**: 2026-11-15
- **Summary**: GitHub Actions CI run failures (`main(65793fb)`); test audit identified TS2307 static import resolution errors on `/wasm/*.js` paths during `bun run typecheck`, and punctuation trimming calibration on ATS keywords.
- **Changes**:
  - `services/atsEngine.ts` & `services/pdfExportService.ts`: replaced static dynamic import syntax with runtime-evaluated dynamic module loading, preventing TypeScript compiler from trying to resolve `/wasm/*.js` as static local modules during `tsc --noEmit`.
  - `services/atsEngine.ts` & `crates/ats_engine/src/lib.rs`: improved token normalization to strip trailing sentence punctuation (e.g. `AWS.` -> `aws`) while preserving inner dots (`node.js`); calibrated ATS score formula for realistic keyword density and structure bonuses.
  - Test suites: verified all 60 automated unit tests pass with 0 failures under `bun test`.
  - Typecheck & Build: verified `bun run typecheck` passes with 0 errors and `bun run build` generates clean production assets in 1m 13s.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.2.1`.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.2.1`.
  - `public/version.json`: bumped deployed metadata version to `2.2.1`.
  - `PROJECT-INFO.md`: updated current version to `v2.2.1`.

### 2.2.0 - implement Option 3 Rust typographic editorial PDF engine

- **Date**: 2026-11-15
- **Summary**: implemented Option 3 — typographic editorial vector PDF layout engine in Rust compiled to WebAssembly with balanced margins, multi-page pagination, and client fallback.
- **Changes**:
  - `crates/pdf_engine/`: created standalone Rust crate with `Cargo.toml`, `README.md`, and `src/lib.rs` implementing native, zero-dependency PDF 1.4 vector generation, Times-Roman serif typography, word-boundary paragraph wrapping, balanced 0.75-inch letterpress margins, automatic multi-page tree calculation, and `wasm-bindgen` WebAssembly exports.
  - `services/pdfExportService.ts`: implemented client-side dual-engine PDF export service that dynamically leverages the Rust WebAssembly vector engine (`/wasm/pdf_engine_bg.wasm`) when available, with an identical high-fidelity jsPDF fallback layout.
  - `components/OutputSection.tsx`: integrated `downloadEditorialPdf` into the floating action island PDF download button.
  - `test/pdfExportService.test.ts`: added automated unit test suite covering PDF blob generation, MIME type verification, and multi-paragraph pagination (expanding test suite to 60 tests across 8 suites).
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.2.0`.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.2.0`.
  - `public/version.json`: bumped deployed metadata version to `2.2.0`.
  - `PROJECT-INFO.md` & `README.md`: updated file trees, stack matrices, architecture docs, and test suite counts.

### 2.1.10 - implement Option 2 Rust high-performance SSRF scraper engine

- **Date**: 2026-11-15
- **Summary**: implemented Option 2 — high-performance Rust scraper with low-level socket inspection, SSRF defense, streaming byte caps, and clean HTML text extraction.
- **Changes**:
  - `crates/fetch_url/`: built high-performance, memory-safe Rust SSRF scraper crate (`Cargo.toml`, `README.md`, `src/lib.rs`, `src/main.rs`) utilizing Tokio and Rustls.
  - Implemented strict SSRF protocol and socket verification: HTTPS enforcement, non-standard port blocking, credential stripping, DNS resolution, and comprehensive IP blacklisting across loopback (`127.0.0.0/8`), RFC 1918 private subnets (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`), and AWS/GCP cloud metadata endpoints (`169.254.169.254`).
  - Added bounded manual redirect inspection (max 3 hops with host/IP re-verification at each hop) and streaming 2 MB byte cap with 8-second hard timeout.
  - Implemented fast HTML sanitization and entity decoding, extracting plain text capped at 12,000 characters.
  - Added native Rust unit tests validating URL syntax rules, IPv4/IPv6 private ranges, and HTML text stripping.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.10`.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.1.10`.
  - `public/version.json`: bumped deployed metadata version to `2.1.10`.
  - `PROJECT-INFO.md` & `README.md`: updated file directory maps, architecture docs, and tech stack references.

### 2.1.9 - implement Option 1 Rust WASM ATS & keyword intelligence engine

- **Date**: 2026-11-15
- **Summary**: implemented Option 1 — Rust WebAssembly ATS keyword matching and resume intelligence as the first phase of integrating Rust into CoverCraft.
- **Changes**:
  - `crates/ats_engine/`: created standalone Rust crate with `Cargo.toml`, `README.md`, and `src/lib.rs` implementing zero-allocation resume tokenization, stop word filtering, section header extraction, quantifiable metrics identification, Jaccard/frequency-weighted ATS match scoring, and `wasm-bindgen` WebAssembly exports.
  - `services/atsEngine.ts`: implemented client-side dual-engine service that dynamically loads compiled WebAssembly (`/wasm/ats_engine.wasm`) with an identical high-performance TypeScript AST engine fallback, ensuring 100% browser and offline compatibility.
  - `components/AtsScoreCard.tsx`: built responsive editorial UI component featuring real-time ATS match percentage badges, grade chips, matched target keyword pills, missing keyword suggestions, and quantifiable proof points counter.
  - `components/InputSection.tsx`: mounted `<AtsScoreCard />` seamlessly between candidate/job inputs and tone configuration.
  - `test/atsEngine.test.ts`: added automated unit test suite covering token extraction, metrics detection, and ATS alignment calculation (expanding test suite to 58 tests across 7 suites).
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.9`.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.1.9`.
  - `public/version.json`: bumped deployed metadata to `"2.1.9"`.
  - `PROJECT-INFO.md` & `README.md`: updated tech stack, feature tables, architecture diagrams, and test suite counts.

### 2.1.8 - add docs/POSTING-GUIDE.md for social launch & portfolio references

- **Date**: 2026-11-09
- **Summary**: saving and documenting social showcase hooks, LinkedIn architecture talking points, Twitter/X video demo script, and portfolio card copy in a dedicated file for future AI reference and human posting.
- **Changes**:
  - `docs/POSTING-GUIDE.md`: created comprehensive social posting reference guide covering platform-specific hooks (LinkedIn system design & SSRF narrative, Twitter/X visual showcase demo script, portfolio card block for `abufolio.vercel.app`, and AI rule checklist).
  - `docs/PORTFOLIO-FRAMING.md`: updated language rules to recognize verified automated test suites, server-side JWKS auth, and rate limiting; cross-referenced `docs/POSTING-GUIDE.md`.
  - `README.md`: linked `docs/POSTING-GUIDE.md` under Docs section.
  - `PROJECT-INFO.md`: synced version to `v2.1.8` and registered `docs/POSTING-GUIDE.md` in directory map.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.8`.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.1.8`.
  - `public/version.json`: bumped deployed metadata version to `2.1.8`.

### 2.1.7 - update release workflow conventions

- **Date**: 2026-11-09
- **Summary**: user commanded that user instructions are sovereign and final, overriding any maintainer rule, and instructed that standardized direct commit-and-push workflow for release updates.
- **Changes**:
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.7`.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.1.7`.
  - `public/version.json`: bumped deployed version metadata to `2.1.7`.
  - `PROJECT-INFO.md`: synced version reference to `v2.1.7`.

### 2.1.6 - update README and PROJECT-INFO for CC logo and v2.1.x features

- **Date**: 2026-11-09
- **Summary**: registering all recent updates (bespoke CC monogram badge, synchronized browser tab favicon, self-contained serverless architecture, live update notification toast, heuristic resume cleaner, and 53 Bun tests across 6 suites) in README.md and PROJECT-INFO.md, followed by commit and push.
- **Changes**:
  - `README.md`: registered the bespoke CC monogram badge, browser tab favicon synchronization, proactive live update notification toast, self-contained serverless architecture, layout-aware PDF extraction, heuristic resume structuring, and updated automated testing to 53 tests across 6 test suites.
  - `PROJECT-INFO.md`: updated version to `v2.1.6`; added Subsection 3.4 for the bespoke CC monogram and favicon typography system; added Subsection 4.3 for the live update notification toast; added Subsection 5.6 for layout-aware PDF extraction & heuristic resume structuring (`cleanCrampedResumeText`); added Subsection 5.7 for Vercel serverless bundling invariants; updated the project directory tree and CLI reference to reflect `server/` offline test modules and 53 Bun tests across 6 suites; updated portfolio resume bullets.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.6`.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.1.6`.
  - `public/version.json`: bumped deployed metadata version to `2.1.6`.

### 2.1.5 - redesign logo with bespoke CC serif monogram and sync browser tab favicon

- **Date**: 2026-11-09
- **Summary**: updating the logo badge to a professional-looking "CC" as text and synchronizing the exact same design for the browser tab icon.
- **Changes**:
  - `components/Header.tsx`: upgraded brand logo to a high-end editorial monogram badge featuring an obsidian squircle (`bg-stone-900 dark:bg-stone-950`), subtle warm amber border (`border-amber-500/35`), and serif typography (`Playfair Display`) with dual-tone lettering (off-white "C" and warm amber "C").
  - `public/favicon.svg` & `favicon.svg`: redesigned browser tab favicon with an identical obsidian squircle, amber accent border stroke, and matching Playfair serif dual-tone "CC" typography for crisp, recognizable display in browser tabs across light and dark OS themes.
  - `components/UpdateNotification.tsx`: bumped `CURRENT_APP_VERSION` to `2.1.5`.
  - `public/version.json`: bumped version metadata to `2.1.5`.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.5`.

### 2.1.4 - make serverless functions self-contained & add update notification toast

- **Date**: 2026-11-09
- **Summary**: Vercel serverless runtime (`@vercel/node`) fails to resolve subdirectories inside `api/` (such as `api/_utils/`), resulting in runtime `FUNCTION_INVOCATION_FAILED` (HTTP 500) before reaching function handlers; add proactive update notification toast so users are prompted to refresh whenever a new deployment is published.
- **Changes**:
  - `api/openrouter.ts`: made 100% self-contained with zero local relative imports. Inlined Google token verification, sliding-window rate limiting, and prompt builders directly into the endpoint file. Eliminates all module resolution, path alias, and bundler stripping failures on Vercel.
  - `api/fetch-url.ts`: made 100% self-contained with zero local relative imports. Inlined Google token verification, rate limiting, and SSRF security validation.
  - `server/`: established clean dedicated server helper modules (`auth.ts`, `prompts.ts`, `rateLimiter.ts`, `urlSecurity.ts`) for offline unit testing, completely separated from the serverless deployment directory.
  - `components/UpdateNotification.tsx`: added lightweight version polling component that checks `/version.json` on interval and window focus/visibility; displays an editorial floating toast with "Refresh to Update" button whenever a newer build is deployed.
  - `public/version.json`: added deployment version metadata file.
  - `test/auth.test.ts`, `test/openrouter.test.ts`, `test/urlSecurity.test.ts`: updated imports to reference `../server/*`.
  - `tsconfig.json`: added `"server"` to `include` array.
  - `App.tsx`: integrated `<UpdateNotification />` and bumped footer version badge to `CoverCraft Studio v2.1.4`.

### 2.1.3 - fix resume auto-format spacing & repair Vercel serverless ESM execution

- **Date**: 2026-11-09
- **Summary**: fix cramped resume text caused by single-space PDF extraction and silent failure in auto-format; repair Vercel serverless 500 invocation crash (`FUNCTION_INVOCATION_FAILED`) that was breaking cover letter generation on production; add heuristic resume structuring.
- **Changes**:
  - `api/_utils/`: moved serverless utility modules (`auth.ts`, `prompts.ts`, `rateLimiter.ts`, `urlSecurity.ts`) into `api/_utils/` with explicit `.ts` import extensions to fix Node ESM resolution (`ERR_MODULE_NOT_FOUND`) and prevent Vercel from deploying internal helper files as standalone public endpoints.
  - `api/openrouter.ts`: updated imports to `./_utils/*.ts`; expanded fallback pool to include `nvidia/nemotron-3.5-lightning:free` and `google/gemma-4-31b-it:free`; increased `max_tokens` from 2048 to 3072 to prevent reasoning token truncation; added fallback to `choices[0].text`.
  - `api/fetch-url.ts`: updated helper imports to `./_utils/*.ts`.
  - `services/resumeCleaner.ts`: added heuristic structuring utility `cleanCrampedResumeText` that identifies section headers (`EXPERIENCE`, `EDUCATION`, `SKILLS`, etc.), inserts double newlines, places bullet points (`•`, `●`, `▪`, etc.) onto new lines, isolates contact info, and normalizes spacing.
  - `components/InputSection.tsx`: refactored PDF text extraction to track Y coordinates and EOL markers rather than `.join(' ')`, preserving line breaks and paragraph spacing; applied `cleanCrampedResumeText` to both PDF and DOCX extractions; rewired `Auto-Format` button to format existing textarea content (with AI when authenticated and fallback to local clean when offline/unauthenticated) or open document picker if empty.
  - `services/geminiService.ts`: updated `formatResumeText` to throw descriptive error messages on API failure rather than silently swallowing errors and returning cramped text.
  - `test/auth.test.ts`, `test/openrouter.test.ts`, `test/urlSecurity.test.ts`: updated helper imports to `../api/_utils/*.ts`.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.3`.

### 2.1.2 - update release and verification workflow conventions

- **Date**: 2026-11-09
- **Summary**: no gate passes or test runs may be performed without explicit user proceed, and after every code update the AI must stop, summarize changes, and ask for permission before committing, pushing, or running gates.
- **Changes**:
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.2`.

### 2.1.1 - update free models & add resilient multi-tier fallback for OpenRouter

- **Date**: 2026-11-09
- **Summary**: generation error; investigation revealed OpenRouter retired `nvidia/nemotron-3-super-120b-a12b:free` (HTTP 404) and `google/gemma-4-26b-a4b-it:free` was experiencing upstream 429 rate limit errors from Google AI Studio's shared pool.
- **Changes**:
  - `api/utils/prompts.ts`: updated `ALLOWED_MODELS` and model routing matrix to deploy `nvidia/nemotron-3.5-super-vl:free` (1M context, 12B active MoE) for Thinking Mode and `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` (256k context, 30B-A3B) for Low Latency and resume text formatting. Retained `nemotron-3-ultra-550b-a55b:free` (1M context, 550B frontier model) for Standard and URL modes.
  - `api/openrouter.ts`: implemented automated multi-tier fallback chain across verified free models (`nemotron-3-ultra-550b-a55b:free` ⇄ `nemotron-3.5-super-vl:free` ⇄ `nemotron-3-nano-omni-30b-a3b-reasoning:free`). If an upstream model pool encounters a temporary 404, 429, 502, or 503 error, the handler automatically routes to the next candidate model, preventing user-facing generation failures.
  - `components/ModeSelector.tsx`: updated engine metadata and UI labels to display `Nemotron 3.5 Super VL` and `Nemotron 3 Nano Omni`.
  - `test/openrouter.test.ts`: updated test suite assertions to match new model routing specifications.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.1`.
  - `PROJECT-INFO.md` & `README.md`: updated model routing tables, fallback chain documentation, and tech stack references.

### 2.1.0 - update PROJECT-INFO.md and repo documentation for Bun & v2.1.0 architecture

- **Date**: 2026-11-09
- **Summary**: updating repo files, documentation, and creating a comprehensive, up-to-date PROJECT-INFO.md source of truth summarizing architecture, security boundaries, and features.
- **Changes**:
  - `PROJECT-INFO.md`: completely overhauled and expanded as the definitive source of truth; covers project identity (v2.1.0), Bun v1.4.4 toolchain, exact dependencies, high-end editorial design system, typography tokens (Playfair Display, Instrument Sans, Source Serif 4), Editorial Accent Hierarchy (`Input 01`, `Input 02`, `Config`, `Engine`, `Output 03`, `Archive 04`), native Google button architecture, avatar popover navigation, dual-mode authentication (RS256 JWKS + OAuth access token fallback), SSRF network defense matrix, server-owned prompt architecture with XML isolation, sliding-window rate limiting, client-side document privacy, model routing matrix, file directory map, Bun CLI reference, and verified portfolio/resume bullets.
  - `App.tsx`: bumped footer version badge to `CoverCraft Studio v2.1.0`.
  - `README.md`: updated getting started, stack table, features table, testing, and security model to reflect Bun toolchain (`bun install`, `bun run dev`, `bun test`, `bun run typecheck`, `bun run build`), native Google button, avatar popover menu, and dual-mode token verification.
  - `.github/workflows/ci.yml`: modernized CI pipeline to use `oven-sh/setup-bun@v2` with `bun install`, `bun run typecheck`, `bun test`, and `bun run build`.
  - `docs/PORTFOLIO-FRAMING.md`: updated portfolio card tags, resume bullets, and auth specifications to reflect Bun and server-verified Google authentication.

### 2.0.10 - switch toolchain to Bun and verify all gates and tests

- **Date**: 2026-11-07
- **Summary**: switching from npm to Bun for all tasks and executing the complete gates pass and test suite under Bun.
- **Changes**:
  - `package.json`: switched `"test"` script to `"bun test"`; modernized `"typecheck"` and `"build"` scripts to direct node bin execution for cross-runtime stability on Windows.
  - `scripts/inspect-ui.cjs`: updated target host binding to `127.0.0.1:3000` for deterministic local IPv4 connection under Chrome headless automation.
  - `api/utils/auth.ts`: optimized access token check to target `ya29.` Google OAuth tokens, ensuring malformed token formats fail fast and synchronously.
  - Gates passed:
    - `bun run typecheck`: TypeScript verification passed with 0 errors.
    - `bun test`: All 48 tests across 5 test suites passed cleanly with 0 failures.
    - `bun run build`: Production Vite bundle compiled in 58.3s with 0 errors.
    - Playwright inspection: Desktop and mobile viewports verified with 0 horizontal overflow and interactive dialog confirmation; screenshots saved to `artifacts/`.

### 2.0.9 - differentiate section headings, stack action icons & fix Google sign-in

- **Date**: 2026-11-07
- **Summary**: clear visual differentiation for section headings in font, size, placement, and colors; removing automatic Gmail ID leakage and centering Google Sign-In via native button; and stacking icons vertically centered on top of action button text across the page.
- **Changes**:
  - `components/GoogleButton.tsx`: replaced Google's auto-personalized iframe with a clean, centered native button with the official 4-color Google G icon; supports `size="small"` (minimized inside the avatar collapse menu) and `size="large"` (centered in the unauthenticated empty card); eliminated automatic Gmail ID leakage and layout displacement.
  - `services/auth.tsx`: added `handleAccessToken` callback and hooked `google.accounts.id.disableAutoSelect()` into `signOut()` to prevent sticky account locking.
  - `api/utils/auth.ts`: extended `verifyGoogleToken` to support both RS256 JWT ID tokens and Google OAuth access tokens via Google tokeninfo validation.
  - `components/Header.tsx`: centered and minimized the Google Sign-In button inside the avatar menu card (`size="small"`).
  - `components/InputSection.tsx`: stacked icons on top of text for `Upload Document`, `Auto-Format`, and `ExampleToggle` sample actions; centered sign-in card; added `Input 01 · Candidate Profile`, `Input 02 · Target Specification`, and `Config · Prose Stylistics` mono kickers with warm bronze indicator hierarchy.
  - `components/ModeSelector.tsx`: differentiated heading with `Engine · Model Pipeline` kicker and warm amber status badge.
  - `components/OutputSection.tsx`: differentiated heading with `Output 03 · Final Manuscript` kicker, emerald live indicator, and executive `Playfair Display` display typography; styled Factuality & Alignment Audit with emerald verified badge.
  - `components/DraftsSection.tsx`: differentiated heading with `Archive 04 · Local Repository` mono kicker and slate counter pill.
  - `components/icons.tsx`: added official 4-color `GoogleGIcon`.
  - `App.tsx`: bumped version badge to `v2.0.9`.

### 2.0.8 - add abufolio portfolio cta and Playfair Display font in footer

- **Date**: 2026-11-07
- **Summary**: adding the abufolio portfolio line and its Playfair Display font from the Linkly footer to CoverCraft's footer.
- **Changes**:
  - `index.html`: added `Playfair+Display:wght@400;600;700` to the Google Fonts stylesheet link.
  - `index.css`: added `--font-display` Playfair Display definition to `@theme` and styled `.foot-cta`, `.foot-cta-kicker`, `.foot-cta-link` with warm theme tokens, hover transitions, and dark mode support.
  - `App.tsx`: added the abufolio portfolio link block (`Like this build? There's more of my work` / `Open my portfolio ↗`) linking to `https://abufolio.vercel.app`; bumped footer version badge to `v2.0.8`.

### 2.0.7 - replace AI slop with editorial design & add avatar popover nav

- **Date**: 2026-11-07
- **Summary**: replacing generic neon styling (neon purple/teal gradients, sparkles, glowing badges) in favor of high-end editorial options, and fixing the mobile navbar Google Sign-In leakage using an avatar circle popover with embedded sign-in and theme toggle.
- **Changes**:
  - `index.css`: eliminated neon gradients and glowing mesh overlays; instituted a timeless editorial design system with obsidian (`#0c0c0d`), warm alabaster/parchment (`#faf9f5`), antique saddle bronze, and forest patina; redesigned tactile hardware `.double-bezel` containers and stationery paper surfaces.
  - `components/Header.tsx`: completely resolved mobile header nav bar button overflow by replacing raw Google OAuth buttons with a clean, unified avatar circle button (`#profile-menu-button`). Clicking opens an animated floating popover dialog (`role="dialog"`) with full Google Sign-In, profile details, sign out, and a tactile two-pill light/dark mode segmented toggle with outside-click and `Escape` dismissals.
  - `components/UI.tsx`: removed tacky purple gradient styling from primary CTA buttons in favor of commanding obsidian/chalk editorial buttons (`bg-stone-900 dark:bg-stone-100`); refined neutral stone segmented controls.
  - `components/icons.tsx`: added clean, minimalist SVG `UserIcon` for avatar fallback state.
  - `App.tsx`: replaced rainbow gradient headline with grotesque typography and italic serif emphasis (`em`); replaced sparkle pills with editorial mono badge `EDITORIAL STUDIO · FACTUALLY GROUNDED`; bumped version to `v2.0.7`.
  - `components/ModeSelector.tsx`: replaced sparkles with technical `Synthesis Engine` indicator and understated stone badge cards.
  - `components/InputSection.tsx`: upgraded inputs to warm stone borders; replaced tacky "AI format" pill with clean `Auto-Format` utility; refined privacy callout and unauthenticated empty state.
  - `components/OutputSection.tsx`: replaced rainbow foil gradient rule with subtle hairline divider; refined factuality checklist and letterhead stationery preview.
  - `components/DraftsSection.tsx`: replaced purple badges and multi-color gradient avatars with muted stone monogram tiles.
  - `scripts/inspect-ui.cjs`: updated automated Playwright inspection script to test the new `#profile-menu-button` popover dialog, theme switching, and desktop/mobile responsiveness.

### 2.0.6 - fix mobile and desktop UI misplacements verified with Playwright

- **Date**: 2026-11-07
- **Summary**: checking and fixing UI misplacements across desktop and mobile viewports with Playwright automation, followed by end-to-end interactive and gates testing.
- **Changes**:
  - `components/UI.tsx`: upgraded `Segmented` component with adaptive mobile responsive layout (`grid grid-cols-2 sm:flex` for 4 options and 2 options); eliminated horizontal clipping, word wrapping, and tab overflow.
  - `components/Header.tsx`: balanced responsive navbar layout on small viewports (<400px); prevented Google Sign-In and theme toggle collision; added `id="theme-toggle-btn"` and compact mobile brand badge.
  - `components/InputSection.tsx`: fixed squished `[ Text | URL ]` tab header by switching to responsive column-to-row flex; balanced "Upload PDF / DOCX" and "AI format" buttons to full container width on mobile; updated textarea typography to clean sans-serif; unified sample preview triggers.
  - `components/ModeSelector.tsx`: integrated responsive 2x2 grid for mobile tabs (`Standard`, `Thinking Mode`, `Low Latency`, `Search Grounding`); fixed label wrapping and improved contrast.
  - `components/OutputSection.tsx`: made floating action toolbar responsive with `flex-wrap` and compact icon-first labels on mobile; fixed checklist header wrapping; enhanced document sheet styling with warm ivory and rich dark stationery themes.
  - `components/DraftsSection.tsx`: ensured draft deletion button is accessible on touch screens without requiring desktop hover.
  - `index.css`: defined missing Tailwind v4 `--color-accent-950` and `--color-accent2-950` variables; optimized `.double-bezel` container padding for mobile; fixed dark-mode button contrast.
  - `App.tsx`: bumped version badge to `v2.0.6`; made footer metadata flex-wrap to prevent horizontal overflow; fixed hero eyebrow contrast.
  - `scripts/inspect-ui.cjs`: automated Playwright test suite capturing desktop & mobile (light, dark, interactive) and asserting zero horizontal page overflow.
  - `artifacts/`: saved desktop & mobile before/after and interactive screenshots for visual verification.
  - Verification: all 48 test suites passing (`npm test`), clean TypeScript check (`npm run typecheck`), production build succeeded (`npm run build`), and Playwright test suite exited with code 0.

### 2.0.5 - harden security, SSRF protection, agency visual redesign & tests

- **Date**: 2026-11-07
- **Summary**: comprehensive security, reliability, SSRF protection, and factuality hardening per Product Completion Guide, plus agency-tier visual redesign and verification gates pass.
- **Changes**:
  - `api/utils/auth.ts`: implemented server-side cryptographic Google ID token verification against Google JWKS (`https://www.googleapis.com/oauth2/v3/certs`) checking signature, issuer, expiry with clock-skew tolerance, audience, and subject.
  - `api/utils/urlSecurity.ts`: comprehensive SSRF prevention for job-posting URL fetching (enforcing HTTPS, blocking non-standard ports and credentials, resolving DNS and blocking private/loopback/cloud-metadata IPv4/IPv6 addresses including `169.254.169.254`, manual redirect checking up to 3 hops, 8s timeout, 2 MB streaming byte cap, and HTML text cleanup).
  - `api/utils/rateLimiter.ts`: sliding-window rate limiter by verified user `sub` and client IP address; supports Upstash Redis / Vercel KV with in-memory fallback.
  - `api/utils/prompts.ts`: server-owned prompt templates with XML data encapsulation (`<candidate_resume>` and `<target_job_description>`), prompt-injection defense directives, anti-hallucination factual grounding rules, model allowlist, and mode/tone validation.
  - `api/openrouter.ts`: hardened proxy endpoint requiring Google ID token, applying rate limits, rejecting arbitrary `messages`/`model` contracts, and mapping upstream errors (429/502) with redacted logs.
  - `api/fetch-url.ts`: hardened URL endpoint requiring Google ID token, applying rate limits, and executing SSRF-safe URL fetching.
  - `vite.config.ts`: added local development server middleware routing `/api/*` requests through server handlers for complete development-to-production parity without exposing API keys to the client bundle.
  - `services/auth.tsx`: updated AuthContext to manage token lifecycle, monitor expiry, and expose active credentials for API calls.
  - `services/geminiService.ts`: converted to pure authenticated client calling server `/api/*` endpoints; eliminated all direct browser calls to OpenRouter and third-party URLs.
  - `components/Header.tsx`: transformed into a floating detached glass island navbar with refined brand monogram (`C`), PRO badge, verified user status chip, and tactile theme switcher.
  - `components/UI.tsx`: upgraded button system with button-in-button trailing icon badges, micro-scale tactile feedback (`active:scale-[0.98]`), concentric radii, and polished segmented tab controls.
  - `components/ModeSelector.tsx`: overhauled model intelligence strip with model badges (Recommended, High Precision, Fastest, Web Grounded), hardware-style segmented pills, and contextual model descriptors.
  - `components/InputSection.tsx`: implemented double-bezel concentric container architecture for candidate resume, target job, and tone selectors; added drag-and-drop resume intake (5 MB cap, 10-page limit, scanned document detection) with word-count indicators and sample previewers.
  - `components/OutputSection.tsx`: transformed document preview into an executive stationery letterpress surface with realistic paper drop-shadow (`doc-surface-card`), top gradient foil accent rule, floating action toolbar island, and progress-tracked pre-flight factuality checklist.
  - `components/DraftsSection.tsx`: upgraded local drafts library into an elegant masonry grid with company monogram tiles, formatted dates, line excerpts, and hover micro-interactions.
  - `services/draftStorage.ts`: implemented schema v2 with migration from `drafts_local`, quota recovery, and clear-all action.
  - `index.css`: added multi-layer atmospheric radial mesh lighting (`.bg-ambient`), concentric curves, double-bezel utilities, and luxury document paper shadow profiles.
  - `App.tsx`: updated hero section with high-contrast headline, optical eyebrow badge, and balanced layout rhythm.
  - `test/`: added comprehensive automated test suite covering auth, SSRF, prompts, drafts, and file validation (48 tests passing).
  - `package.json` & `.github/workflows/ci.yml`: added `npm test` script and GitHub Actions CI workflow.
  - `README.md` & `PROJECT-INFO.md`: updated documentation, architecture, security model, and metrics.

### 2.0.4 - remove stale snapshot and unused AI Studio metadata

- **Date**: 2026-10-26
- **Summary**: delete the local review snapshot and `metadata.json` if they were not needed.
- **Changes**:
  - `covercraft-review/` — deleted from disk (346 KB, untracked, gitignored duplicate of the app; no `.git`, no unique files).
  - `metadata.json` — deleted (tracked; AI Studio artifact, referenced by nothing — not Vite, the app, Vercel, or the docs).
  - `.gitignore`: dropped the now-obsolete `covercraft-review/` rule; `artifacts/` stays ignored.
  - `PROJECT-INFO.md`: tracked-file count `42` → `41`; commit count refreshed.

### 2.0.3 - real app screenshots as README hero; remove key-writing launcher

- **Date**: 2026-10-26
- **Summary**: two issues from 2.0.2 — the README hero was the OG banner rather than the product, and `start-ai.bat` wrote a plaintext API key into the repo root.
- **Changes**:
  - `README.md`: hero replaced with real captures of the running app (light + dark, 1440×1750) at `docs/assets/`; dark-mode screenshot linked below the hero.
  - `start-ai.bat`: **deleted** — it wrote `.opencode.json` (containing `OPENROUTER_API_KEY`) to the working directory; OpenCode's own auth/config replaces it.
  - `.gitignore`: `artifacts/` added (local working screenshots).
  - Captures also copied to `artifacts/` as `covercraft-home-light.png` / `covercraft-home-dark.png`.

### 2.0.2 - repo polish: README, LICENSE, docs/ layout

- **Date**: 2026-10-26
- **Summary**: item 2 of the portfolio plan (repo polish), plus a request to organize the repo files cleanly.
- **Changes**:
  - `README.md`: rewritten — hero + live demo, feature table, architecture diagram, endpoint and model-routing tables, stack, project layout, setup/deploy, an explicit security model (what *is* and *isn't* protected), status/limitations, docs index, license.
  - `LICENSE`: added — all rights reserved, source available for viewing/evaluation only.
  - `docs/`: `bug and fixes summary/` → `docs/bugs-and-fixes/`, `PASTE- sandbox browser/` → `docs/sandbox-browser/`, `PORTFOLIO-FRAMING.md` → `docs/PORTFOLIO-FRAMING.md` (all `git mv`, history preserved).
  - References updated in `PROJECT-INFO.md` and `docs/bugs-and-fixes/BUGS-AND-FIXES.template.md`.
  - `.gitignore`: ignore `.env` and `.opencode.json` (the latter is written with a live key by `start-ai.bat`).
  - `PROJECT-INFO.md`: tracked-file/commit counts and last-commit date refreshed.
  - GitHub repo metadata: description set, 12 topics added (done via `gh repo edit`; not a file change).

### 2.0.1 - portfolio framing for an AI engineering audience

- **Date**: 2026-10-26
- **Summary**: CoverCraft positioned on abufolio for a Data & Analytics / Applied AI audience; the current card leads with "AI-powered" and reads as a UI wrapper, not an engineering build.
- **Changes**:
  - `PORTFOLIO-FRAMING.md`: positioning doc — category→mechanism rule, four-beat reading order, feature→mechanism translation table, paste-ready abufolio card block (eyebrow/title/body/tags), three resume bullets, honest role-fit map, word rules, and the limitations deferred to the case notes.
  - No application code touched; card implementation stays in the abufolio repo.

### 2.0.0 - adopt versioned commits + universal COMMIT-HISTORY.md log

- **Date**: 2026-10-17
- **Summary**: every repo carries the same recognizable commit-log file name (`COMMIT-HISTORY.md`, repo root); numbering starts at `2.0.0` (history before this commit is unversioned).
- **Changes**:
  - `COMMIT-HISTORY.md`: created at the repo root (same universal name in every project).
