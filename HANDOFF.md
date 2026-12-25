# CoverCraft — Agent & Harness Handoff

> **Last Updated:** 2026-12-26 | **Current Version:** `v2.6.8` | **Head Branch:** `main` (`origin/main`)  
> **Live Site:** https://coverltr.vercel.app/ | **Repo:** https://github.com/abustark/cover_letter_gen

---

## 1. Current Standing

- **Production Status:** Deployed on Vercel with a clean working tree and passing GitHub Actions CI (`Typecheck, Test & Build` + `Build Rust WASM ATS Engine`) and 5/5 daily `AI Model Health Probe` runs.
- **Line Endings & CI:** `.gitattributes` pins `* text=auto eol=lf` across Windows dev and Ubuntu CI; `ci.yml` uses the active `https://wasm-bindgen.github.io/wasm-pack/installer/init.sh` installer with `set -euo pipefail`, and both workflows use `actions/checkout@v5` + `actions/setup-node@v5` (Node 22).
- **Active AI Providers (Server-Only, `api/openrouter.ts`):**
  - **Primary (Groq LPU):** `qwen/qwen3.8-27b` (fast formatting, bullet synthesis, outreach) & `openai/gpt-oss-120b` (cover letters, explicit `reasoning_effort`).
  - **Fallback (OpenRouter `:free`):** `nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `openrouter/free`, and Gemma free fallbacks.
  - All server secrets (`GROQ_API_KEY`, `OPENROUTER_API_KEY`, `UPSTASH_REDIS_REST_*`) live strictly server-side. Client `import.meta.env` exposes only public identifiers (`VITE_GOOGLE_CLIENT_ID`, optional `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).

---

## 2. Key Work Completed (`v2.5.10` → `v2.6.8`)

- **Studio Expansion (`v2.5.10`–`v2.6.1`):**
  - ATS v2 (synonyms, multi-word phrases, semantic fit), factuality claim cross-check, inline editor + word diff, Packet ZIP export, IndexedDB multi-persona Resume Vault + Application Tracker & Analytics, optional BYOK (`sessionStorage` default), PWA shell (`manifest.webmanifest`, `sw.js`), Zod validation schemas, telemetry logger, daily model health probe, `check:api` bundler check, and split `docx`/`mammoth` vendor chunks.
- **Editorial UI & Mobile Polish (`v2.6.2`–`v2.6.6`):**
  - Added `AGENTS.md` Rule 7 (easy-to-hard implementation order), `.paper-grain`, `.skeleton-shimmer`, `.scroll-fade-x`, `tabular-nums`, Focus Reader overlay, unified bottom Archive Dock (`Saved Drafts` · `Tracker`), single-row `StepProgressRail`, optional `xl:` Split-Pane Studio, redesigned grouped **Tailored Application Action Deck** with labeled `PDF` / `DOCX` / `ZIP` / `Regenerate` / `Close` buttons, removed the hero tagline pill, and moved **Resume Vault** & **BYOK Key** into the top-right Header menu.
- **CI Fix & Outreach Overhaul (`v2.6.3`, `v2.6.7`):**
  - Added `.gitattributes` LF pin + normalized working tree files; fixed 404 `wasm-pack` installer URL in `.github/workflows/ci.yml`.
  - Fixed outreach character-counting gibberish (`52 space / 53 A...`) by switching outreach to `qwen/qwen3.8-27b`, raising `maxTokens` to `1200`, sending explicit `reasoning_effort: 'low'` on Groq `gpt-oss`, adding `stripThinkTags()` + `looksLikeScratchpad()`, redesigning outreach cards (live LinkedIn char meter, parsed email Subject bar + Copy Subject, Regenerate), and adding inline `Hide Prep` / `Collapse Prep ↑` controls in Interview Prep.
- **Polish & Optional Feature Suite (`v2.6.8`):**
  - Attached `buildByokHeaders()` to `formatResumeText`; wired `AI Rewrite` chips + textarea selection inside Focus Reader Mode; added `test/v268Features.test.ts`; bumped CI actions to v5 / Node 22; synced `README.md` & `HANDOFF.md`.
  - Added 1-click **`Track`** button in Output Action Deck, inline **Edit** + follow-up urgency badges (`Overdue` / `Due Today` / `Due in Xd`) in Tracker, saved outreach snippets inside `Draft.outreach` (with `LI` / `Email` / `Why Us` / `TY` badges), optional saved **Letterhead** contact header for PDF/DOCX exports (`services/letterhead.ts`), and **URL-mode `Fetch Preview`** button feeding fetched postings straight into ATS scoring, Resume Vault ranking, and Interview Prep.

---

## 3. Mandatory Rules for Any New Agent / Harness

Read `AGENTS.md` before making changes:
1. **User Request Supremacy** — direct user instructions override defaults.
2. **Immediate Commit & Push** after requested changes unless told otherwise.
3. **No Unprompted Gates** — never run `bun test`, `bun run typecheck`, `bun run build`, or `inspect-ui` without explicit user proceed (and remind in summary if not run).
4. **Easy-to-Hard Order** — sort multi-item implementations from easy/fast to hard.
5. **Strict Versioning (`2.x.y`, max `.10`)** — one version per turn synced across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.
6. **Self-Contained `api/` Endpoints** — zero relative imports inside `api/openrouter.ts` or `api/fetch-url.ts`.
