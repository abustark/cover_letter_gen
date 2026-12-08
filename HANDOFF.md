# CoverCraft — Agent & Harness Handoff

> **Last Updated:** 2026-12-08 | **Current Version:** `v2.5.9` | **Head Branch:** `main` (`origin/main`)  
> **Live Site:** https://coverltr.vercel.app/ | **Repo:** https://github.com/abustark/cover_letter_gen

---

## 1. Current Standing

- **Production Status:** Deployed on Vercel with a clean working tree.
- **Verification Gates:** Last full local CI pass (`bun run typecheck`, `bun test` — 64/64 tests across 8 files, `npm run build`) passed cleanly at `v2.5.7` (`92ea41f`). Subsequent changes (`v2.5.8` JPEG OG image compression & `v2.5.9` docs synchronization) touched only static assets/markdown/meta tags.
- **Active AI Providers (Server-Only, `api/openrouter.ts`):**
  - **Primary (Groq LPU):** `qwen/qwen3.8-27b` (fast formatting/bullet synthesis) & `openai/gpt-oss-120b` (cover letters).
  - **Fallback (OpenRouter `:free`):** `nvidia/nemotron-3.5-lightning:free` (prioritized with `reasoning: { effort: 'none' }` for sub-second non-reasoning output), `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `openrouter/free`, and Gemma free fallbacks.
  - All API keys (`GROQ_API_KEY`, `OPENROUTER_API_KEY`) live strictly server-side; only `VITE_GOOGLE_CLIENT_ID` is exposed to the client.

---

## 2. Summary of Work Completed (`v2.4.1` → `v2.5.9`)

### Resume Parsing, Export & ATS Intelligence
- **LaTeX & Text Extraction (`services/resumeExportService.ts`, `services/resumeCleaner.ts`):**
  - Fixed inline uppercase section header parsing (`cleanCrampedResumeText`), stripped nested `\href{\underline{...}}`, math delimiters (`$|$`), and stray escapes, and fixed escaped-space regex (`/(?<!\\)\\(?=[ \t\n])/g`) so `\\` line breaks never leave orphan backslashes (`v2.4.3`, `v2.4.4`, `v2.5.1`).
- **Executive PDF & `.tex` Exporters (`services/resumeExportService.ts`):**
  - Calibrated PDF and LaTeX outputs to the user's Charter / Slate-Navy reference template (`0.5in` margins, `22pt` centered name, `RGB(25,45,70)` headers, `0.9pt` rules, full-italic `Technologies:` rows, `R²` superscript support) (`v2.4.5`).
- **ATS Alignment Injector & AI Tailor (`components/AtsScoreCard.tsx`, `api/openrouter.ts`, `server/prompts.ts`):**
  - Added multi-variant domain-classified offline phrasing (`Cycle Style`) + `suggest-bullet` AI synthesis endpoint (`v2.4.5`).
  - Fixed 502 error on `AI Tailor` by replacing defunct Groq models with `qwen/qwen3.8-27b`, raising `max_tokens` from `180` to `600`, adding `reasoning: { effort: 'none' }` on Nemotron, and prioritizing active free models (`v2.4.6`, `v2.4.7`).
  - Resolved TypeScript build errors in `api/openrouter.ts` and `AtsScoreCard.tsx` (`v2.5.0`).

### Authentication, Persistence & UI Polish
- **Offline Multi-Draft Persistence (`services/draftStorage.ts`, `App.tsx`):** Fixed sequential draft saving (`v2.4.2`), added atomic `deleteDraftItem()`, incremental `QuotaExceededError` pruning, and persisted JSON draft imports (`v2.5.6`).
- **Social Previews & Meta Tags (`public/og-image.jpg`, `index.html`):** Replaced legacy v1 preview with a `1200x630` (~100 KB) dark-obsidian & warm-bronze JPEG banner and updated OpenGraph/Twitter meta tags for WhatsApp, LinkedIn, X/Twitter, and Instagram (`v2.5.7`, `v2.5.8`).
- **Google One Tap & FedCM (`services/auth.tsx`, `components/GoogleButton.tsx`):**
  - Enabled `useGoogleOneTapLogin` with `use_fedcm_for_prompt: true` and switched `GoogleButton` to `<GoogleLogin use_fedcm_for_button={true} />` so desktop/Android Chrome uses native FedCM account choosers instead of legacy popups (`v2.4.8`, `v2.4.10`).
  - Fixed the white iframe backdrop in dark mode (`style={{ colorScheme: 'light' }}` + `rounded-full overflow-hidden`, `v2.5.2`) and locked `theme="filled_black"` so toggling Light/Dark never re-renders the Google iframe or shifts the `"Sign in with Google"` font (`v2.5.4`).
- **Update Toast & Typography (`components/UpdateNotification.tsx`, `vercel.json`, `App.tsx`, `index.css`, `index.html`):**
  - Added `Cache-Control: no-cache, no-store, must-revalidate` for `/version.json` and `/index.html`, plus pre-reload cache refresh on `"Refresh to Update"` (`v2.4.10`).
  - Restored warm bronze accent (`text-accent-700 dark:text-accent-400`) on `"commands attention."` (`v2.4.9`), loaded true `Source Serif 4` italic, and locked `html, body` font smoothing (`v2.5.3`).

---

## 3. Mandatory Rules for Any New Agent / Harness

Read `AGENTS.md` before making any changes. Key invariants:
1. **Immediate Commit & Push:** Commit and push immediately after completing requested changes unless told otherwise.
2. **No Unprompted Gates:** Do not run `bun test`, `bun run typecheck`, or `bun run build` without explicit user permission (and remind the user in your reply if not run).
3. **Strict Versioning (`2.x.y`, third number max `.10`):** One version bump per response turn. Keep all 4 locations in sync: `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, and `COMMIT-HISTORY.md` (plus `PROJECT-INFO.md`).
4. **Self-Contained `api/` Endpoints:** Never import from subdirectories inside `api/`; shared testable logic belongs in `server/`.
