# CoverCraft — Agent & Harness Handoff

> **Last Updated:** 2026-12-26 | **Current Version:** `v2.7.0` | **Head Branch:** `main` (`origin/main`)  
> **Live Site:** https://coverltr.vercel.app/ | **Repo:** https://github.com/abustark/cover_letter_gen

---

## 1. Current Standing

- **Production Status:** Deployed on Vercel with clean repository organization, passing GitHub Actions CI (`Typecheck, Test & Build` + `Build Rust WASM ATS Engine`), and 5/5 daily `AI Model Health Probe` runs.
- **Durable Rate Limiting:** `api/openrouter.ts` and `api/fetch-url.ts` both run self-contained Upstash Redis / Vercel Marketplace Redis REST pipelines (`UPSTASH_REDIS_REST_*` or `KV_REST_API_*` with 2.5s timeout and in-memory fallback). `KV_REST_API_URL` and `KV_REST_API_TOKEN` are attached to Preview & Production in Vercel.
- **Security Headers (`vercel.json`):** Enforces `Content-Security-Policy` (tailored for WASM, Google FedCM/One Tap, Google Fonts, optional Supabase, `blob:` PDF workers), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **Line Endings & CI:** `.gitattributes` pins `* text=auto eol=lf` across Windows dev and Ubuntu CI; `ci.yml` uses `https://wasm-bindgen.github.io/wasm-pack/installer/init.sh` with `set -euo pipefail`, and both workflows use `actions/checkout@v5` + `actions/setup-node@v5` (Node 22).
- **Test Suite:** **75 tests across 10 files** (`test/*.test.ts`).
- **Active AI Providers (Server-Only, `api/openrouter.ts`):**
  - **Primary (Groq LPU):** `qwen/qwen3.8-27b` (fast formatting, bullet synthesis, outreach) & `openai/gpt-oss-120b` (cover letters, explicit `reasoning_effort`).
  - **Fallback (OpenRouter `:free`):** `nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `openrouter/free`, and Gemma free fallbacks.
  - Only public identifiers enter client bundles (`VITE_GOOGLE_CLIENT_ID`, optional `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY`).

---

## 2. Recent Milestones (`v2.6.0` → `v2.7.0`)

- **`v2.6.0`–`v2.6.1`:** Responsive UI alignment across v2.5.10 features + split `docx`/`mammoth` vendor chunks.
- **`v2.6.2`–`v2.6.6`:** `AGENTS.md` Rule 7 (easy-to-hard ordering), Focus Reader, Archive Dock, single-row `StepProgressRail`, `xl:` Split-Pane Studio, `.gitattributes` LF pin + `wasm-pack` CI fix, redesigned grouped **Tailored Application Action Deck**, removed hero tagline pill, and moved **Resume Vault** & **BYOK Key** into the Header menu.
- **`v2.6.7`:** Fixed outreach character-counting gibberish (`qwen/qwen3.8-27b`, `maxTokens: 1200`, explicit `reasoning_effort: 'low'`, `stripThinkTags`, `looksLikeScratchpad`), redesigned outreach cards (live LinkedIn char meter, parsed Subject bar + Copy Subject, Regenerate), and added inline `Hide Prep` / `Collapse Prep ↑`.
- **`v2.6.8`:** BYOK headers on `formatResumeText`, Focus Mode AI Rewrite parity, `test/v268Features.test.ts`, Actions v5 / Node 22, 1-click `Track` CTA, Tracker inline Edit + follow-up urgency badges, `Draft.outreach` persistence, saved Letterhead (`services/letterhead.ts`), and URL-mode `Fetch Preview`.
- **`v2.6.9`:** Wired self-contained Upstash Redis / KV REST pipeline rate limiting in `api/openrouter.ts` & `api/fetch-url.ts`, and added `Content-Security-Policy` to `vercel.json`.
- **`v2.6.10`:** **iOS 26/27 Liquid Glass** visual redesign (`.liquid-glass` / `.liquid-glass-subtle` specular-rim blur across floating islands & modals) + full zero-extra-API-token feature suite (word-count/read-time meter, `mailto:` button, Clear + JD word count, Drafts search/sort, `.TXT`/`.MD` export, Header shortcuts legend, ATS Before→After delta badge, workspace auto-save, offline AI cliché audit, JD company/role auto-detect, `Length` selector, Tracker Kanban board, keyword/metric Highlight overlay, SVG Weekly Goal ring + tone response bars, optional `authJwt` in `cloudSync.ts`).
- **`v2.7.0`:** Full repository organization & documentation overhaul — synced `PROJECT-INFO.md`, `README.md`, `HANDOFF.md`, `AGENTS.md`, `docs/README.md`, `.env.example`, and `COMMIT-HISTORY.md` to exact file tree, 75-test count, Node 22, Upstash/KV, CSP, and Liquid Glass tokens.

---

## 3. Mandatory Rules for Any New Agent / Harness

Read `AGENTS.md` before making changes:
1. **User Request Supremacy** — direct user instructions override defaults.
2. **Immediate Commit & Push** after requested changes unless told otherwise.
3. **No Unprompted Gates** — never run `bun test`, `bun run typecheck`, `bun run build`, or `inspect-ui` without explicit user proceed (and remind in summary if not run).
4. **Easy-to-Hard Order** — sort multi-item implementations from easy/fast to hard.
5. **Strict Versioning (`2.x.y`, max `.10`)** — one version per turn synced across `App.tsx`, `components/UpdateNotification.tsx`, `public/version.json`, `public/sw.js`, `PROJECT-INFO.md`, and `COMMIT-HISTORY.md`.
6. **Self-Contained `api/` Endpoints** — zero relative imports inside `api/openrouter.ts` or `api/fetch-url.ts`.
