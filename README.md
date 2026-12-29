<div align="center">
  <img src="docs/assets/covercraft-home-light.png" alt="CoverCraft app: resume and job description filled in, with mode and tone selectors above the sign-in prompt" width="880" />

  <sub><a href="docs/assets/covercraft-home-dark.png">Dark mode screenshot</a></sub>
</div>

# CoverCraft

**Resume + job posting → a tailored cover letter, in the tone you pick.**

[Live demo](https://coverltr.vercel.app/) · [Issues](https://github.com/abustark/cover_letter_gen/issues) · [Project facts](PROJECT-INFO.md)

CoverCraft turns two unstructured documents — a resume (PDF, DOCX, or LaTeX `.tex`) and a job description (pasted text or a posting URL) — into a job-specific cover letter you can stream live, review, copy, export as PDF/DOCX, or archive as a local draft.

---

## Features

| | |
|---|---|
| **Four generation modes & Live SSE Streaming** | Balanced, Thinking (deep reasoning for senior roles), Low Latency, From URL — with word-by-word Server-Sent Events (SSE) token streaming and clean capability-focused UI labels |
| **Multi-provider fast AI routing** | Groq LPU free-tier primary gateway (`openai/gpt-oss-120b`, `qwen/qwen3.8-27b`) with fast OpenRouter `:free` fallback (`nvidia/nemotron-3.5-lightning:free`), 18s timeouts, and automatic failover |
| **Four tones & Custom Instructions** | Professional, Enthusiastic, Confident, Creative — plus optional custom instructions (up to 500 chars) isolated inside server-enforced XML fences |
| **Bespoke CC Monogram & Favicon** | High-prestige `Playfair Display` serif dual-tone monogram badge on an obsidian squircle with warm amber border, mirrored in `public/favicon.svg` and `favicon.svg` |
| **Editorial Accent Hierarchy** | Neutral dark gray (`#131518` / `zinc-900`) & warm alabaster (`#faf9f5`) themes, antique bronze inputs (`Input 01`, `Input 02`), emerald live manuscript (`Output 03`), slate archive (`Archive 04`), and Playfair Display typography |
| **Clean Auth & Navigation** | Official Google Identity Services `<GoogleLogin />` pill with FedCM / One Tap enabled (`theme="filled_black"` inside a matched `#131314` wrapper to prevent light/dark font shifts or flicker) and unified avatar popover menu with light/dark segmented toggle |
| **Live Update Notification** | Proactive version polling (`/version.json`) with an editorial floating toast inviting users to refresh whenever a new deployment goes live |
| **Server-side security boundary** | Google tokens verified cryptographically server-side (RS256 JWKS + strict audience-checked OAuth tokeninfo fallback) with `vercel.json` security headers (`DENY`, `nosniff`); API keys never ship to browser |
| **Self-Contained Serverless Endpoints** | `api/openrouter.ts` and `api/fetch-url.ts` are 100% self-contained for Vercel serverless runtime stability (`vercel.json` `maxDuration` configured); test suites powered by modular `server/` utilities |
| **SSRF-hardened URL reader** | HTTPS enforcement, private/cloud-metadata IP blocking, DNS resolution, bounded manual redirects, streaming byte cap; mirrored in native Rust crate (`crates/fetch_url`) |
| **Strict AI contract** | Model allowlist, input size caps, prompt-injection isolation via XML delimiters, anti-hallucination factual grounding |
| **Rust WASM ATS & Keyword Intelligence** | Sub-millisecond resume tokenizer, keyword alignment scoring, missing requirement flags, metric density detection (`crates/ats_engine`), plus generated **Cover Letter Keyword Alignment** & latency badges |
| **Rust Keyword Auto-Injection & Live Recalculation** | One-click injection of missing requirements into resume experience with real-time Rust AST re-scoring and an interactive "Active Injected Lines" badge strip with one-click removal |
| **Rust WASM Typographic PDF Engine** | Publication-grade vector PDF typesetting and pagination compiled to WebAssembly via `crates/pdf_engine` (`services/pdfExportService.ts`) |
| **In-Browser Overleaf PDF Compiler (<30ms) & Overleaf Handoff** | Direct LaTeX AST parser & 100% vector ATS resume PDF generator calibrated to a Charter / Slate-Navy Overleaf layout (`0.5in` / `36pt` margins, `22pt` centered name, `RGB(25,45,70)` rules, `10pt` body/bullets, `13pt` indent, `11.8pt` leading, clickable `\href` links, 1-page fit), plus a one-click **Open in Overleaf ↗** POST handoff (`openLatexInOverleaf`) |
| **Bi-Directional LaTeX (.tex) Pipeline** | Ingestion of raw `.tex` files with comment sanitization (preserving `\%`), font macro unwrapping (`\resumeSubheading`), math-mode delimiter translation, manual textarea edit sync, and raw LaTeX source export |
| **Interview Prep & STAR Q&A Engine** | Generates verified behavioral and technical interview questions with STAR answers grounded exclusively in verified resume achievements (`services/interviewPrepService.ts`) |
| **Rust Systems SSRF Scraper Engine** | Asynchronous native systems engine with Tokio & Rustls enforcing DNS checks, RFC 1918 & metadata blacklists, and byte-capped streaming via `crates/fetch_url` |
| **Resume Intake & Heuristic Structuring** | Client-side PDF/DOCX/`.tex` parsing (zero server uploads); layout-aware Y-coordinate tracking in `pdfjs-dist`; `cleanCrampedResumeText` two-pass structuring; in-place formatting without re-upload |
| **Style & Factuality Audit (`Number & Fact Check`)** | Offline post-generation checks (zero extra tokens): interactive 5-point review checklist, **Style & AI Cliché Check** listing exact long-sentence previews (`>36` words) with word counts plus one-click **Fix in Edit**, and **Number & Fact Check** verifying percentages, currencies (`$`, `₹`, `INR`, `£`, `€`), multipliers, `R²` scores, comma-separated counts, durations, and years with strict unit/boundary matching; paired with prompt-level sentence-rhythm (15–28 words) and anti-cliché rules |
| **Rate limiting** | Sliding-window quotas by verified Google user `sub` and client IP address; Upstash Redis / Vercel KV adapter support |
| **Export & Local Draft Suite** | One-click safe clipboard copy, Rust WASM typographic PDF, calibrated Overleaf AST PDF & **Open in Overleaf ↗**, DOCX (`docx`), `.tex`, Packet ZIP, 3-line standardized cover letter contact header (`Name` / `Email • Phone • City` / `LinkedIn • Portfolio • GitHub`), saved optional Letterhead contact header, atomic multi-draft persistence (`saveDraftItem` including generated outreach snippets), multi-tab sync, and JSON backup export/import |
| **Outreach & Studio Experience** | **iOS 26/27 Liquid Glass** frosted blur & optical specular edges (Smoked Obsidian dark mode, conic specular rim, two-tier progressive header blur veil, Chromium-only SDF pill refraction, scroll-reactive frost); **Precision Hybrid** copy (`Your Resume`, `Job Description`, `Writing Mode`, `Tone`, `ATS Match · Local Engine`, `Saved Drafts`, `Job Tracker`); full-width balanced `StepProgressRail`; bespoke empty-state icons (`EmptyDraftsIcon`, `EmptyLetterIcon`) and refined guest avatar (`UserIcon`); GPU-composited sliding active pill transitions (`useSlidingIndicator`) across **all** segmented controls (`Writing Mode`, `Text`/`URL`, `Tone`, `Target Length`, `Stacked`/`Split`, `Saved Drafts`/`Job Tracker`, `Preview`/`Edit`/`Compare`, `List`/`Board`); post-generation auto-scroll to `#cover-letter-sheet` with an 8s auto-dismissing floating Liquid Glass toast (`Options ↑`); dedicated cards for LinkedIn DM (live 300-char meter), Cold Email & Thank-You (parsed Subject line + 1-click Copy Subject + `mailto:`), and Why Us? answer; Focus View full-viewport mode with AI Rewrite; unified bottom Archive Dock (`Saved Drafts` search/sort · `Job Tracker` List/Board with spaced `IndexedDB` badge, workflow subtitle, Weekly Goal ring, unified KPI cards & tone response bars); larger `Download Resume:` export row label; keyword/metric Highlight overlay; workspace auto-save; URL-mode `Load Job` preview |
| **Power-User Vault & BYOK** | Multi-persona local Resume Vault (IndexedDB + offline semantic ranking) and optional Bring Your Own Key (Groq / OpenRouter, sessionStorage by default) accessible from the header Workspace menu |
| **PWA & Daily Health Probe** | Installable offline app shell (`manifest.webmanifest`, `sw.js`), `.gitattributes` LF pin across Windows/CI, and daily scheduled GitHub Actions AI model health probe (`check:models`) |
| **Dark / light theme & 120Hz+ smoothness** | Persisted preference, dynamic sliding pill switch (`role="switch"`) on desktop & mobile, directional diagonal curtain View Transition (`theme-sweep-dark` / `theme-sweep-light`) with fade fallback; GPU-isolated compositor layers (`contain: strict`, `translateZ(0)`), `touch-action: manipulation`, `.render-auto` (`content-visibility: auto`) footer, and memoized `liveAts` |
| **Automated testing & CI** | 75 automated tests across 10 test suites in Bun (`bun test`), self-contained API bundler check (`check:api`), daily AI model health probe (`check:models`), GitHub Actions CI (`ubuntu-latest` with Actions v5 / Node 22 + Rust WASM build) |

---

## Architecture

A hardened server security boundary with a rich, privacy-conscious client:

```
Browser (React SPA)
  ├── resume PDF/DOCX/.tex ──► pdfjs-dist / mammoth / LaTeX AST (client-side) ──► clean text
  ├── job description      ──► pasted text (+ optional custom instructions)
  └── job posting URL      ──► POST /api/fetch-url [Auth + SSRF + Rate Limit] ──► clean text (≤ 12k chars)
                                         │
                                         ▼
                POST /api/openrouter [Auth + Server Prompts + Rate Limit + SSE]
                                         │
                      ┌──────────────────┴──────────────────┐
                      ▼                                     ▼
          Groq LPU Primary Gateway             OpenRouter :free Fallback Chain
       (gpt-oss-120b, qwen3.8-27b)        (Nemotron 3.5/3 Nano, openrouter/free)
                      │                                     │
                      └──────────────────┬──────────────────┘
                                         ▼
       SSE Stream ──► checklist · ATS check · copy · PDF · DOCX · .tex · localStorage drafts
```

### Endpoints

| Method | Route | Purpose | Security & Guardrails |
|---|---|---|---|
| `POST` | `/api/openrouter` | Streams or generates cover letters, or formats resumes | Requires Google token via `Authorization: Bearer` · server verifies signature against Google JWKS or strict-audience `tokeninfo` · user & IP rate limits · server-owned system prompts with XML prompt-injection fences · 18s `AbortController` timeout per attempt · Groq primary + OpenRouter `:free` fallback · 50 KB resume / 25 KB JD / 200-char company / 500-char instruction caps · pinned temp 0.7 · `maxDuration: 60` |
| `POST` | `/api/fetch-url` | Safely fetches & extracts job posting text | Requires Google token · user & IP rate limits · HTTPS-only · port 443 only · blocks localhost, private IPs, link-local, and cloud metadata (`169.254.169.254`) · DNS resolution checks · manual redirects (max 3) · 8s timeout · 2 MB stream cap · HTML text extraction (≤ 12k chars) · `maxDuration: 15` |

### Model routing (server-enforced allowlist with Groq primary & OpenRouter auto-fallback)

| Mode | Primary (Groq LPU, when `GROQ_API_KEY` set) | Fallback (OpenRouter `:free`) | Purpose |
|---|---|---|---|
| **Balanced (Standard)** | `openai/gpt-oss-120b` (`reasoning_effort: low`) | `nvidia/nemotron-3.5-lightning:free` | Fast, balanced eloquence and precision |
| **Deep reasoning (Thinking)** | `openai/gpt-oss-120b` (`reasoning_effort: medium`) | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | Low-latency MoE reasoning for senior & executive roles |
| **Quick draft (Low Latency)** | `qwen/qwen3.8-27b` | `nvidia/nemotron-3.5-lightning:free` | Instant rapid-iteration drafting |
| **From URL** | `openai/gpt-oss-120b` (`reasoning_effort: low`) | `nvidia/nemotron-3.5-lightning:free` | Digesting scraped web job postings |
| **Resume formatting, AI Tailor & Outreach** | `qwen/qwen3.8-27b` | `nvidia/nemotron-3.5-lightning:free` | Structured section cleanup, ATS keyword bullets, LinkedIn DM / Cold Email / Why Us? / Thank-You (with `<think>` stripping & scratchpad rejection) |
| **Chain Fallbacks** | `openai/gpt-oss-120b`, `qwen/qwen3.8-27b` | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `openrouter/free`, `google/gemma-4-26b-a4b-it:free` | Resilient automatic failover across free pools |

---

## Stack

| Layer | Choice |
|---|---|
| Toolchain / Runner | **Bun** 1.4+ (primary package manager & test runner) · Node.js 22 LTS (runtime compatibility & CI) |
| UI | React 19, React DOM 19 |
| Build | Vite 6, `@vitejs/plugin-react` |
| Styling | Tailwind CSS v4 (`@tailwindcss/vite`), neutral dark gray & warm alabaster double-bezel themes |
| Typography | Instrument Sans (UI), Source Serif 4 (reading/manuscript), Playfair Display (display) |
| Language | TypeScript 5.8 (`bun run typecheck` / `tsc --noEmit` gate) |
| AI Gateways | Groq LPU OpenAI-compatible API (`GROQ_API_KEY`) + OpenRouter `:free` completions (`OPENROUTER_API_KEY`) with SSE streaming |
| Auth | Google Identity Services (`@react-oauth/google` `<GoogleLogin />`, FedCM / One Tap) with server-side cryptographic token verification |
| Parsing | `pdfjs-dist`, `mammoth`, LaTeX AST extractor (`services/resumeExportService.ts`) — client-side only |
| ATS Engine | Rust WebAssembly (`crates/ats_engine`) with TypeScript dual-mode fallback (`services/atsEngine.ts`) |
| PDF Engines | Rust WASM typographic PDF (`crates/pdf_engine`, `services/pdfExportService.ts`) + Overleaf single-page LaTeX AST compiler (`services/resumeExportService.ts`) |
| Scraper Engine | Native Rust systems engine (`crates/fetch_url`) with Tokio and Rustls SSRF defense |
| Export Suite | Rust WASM vector PDF, Overleaf ATS PDF, `.tex` LaTeX, `docx` Word AST generator, atomic `localStorage` drafts with JSON backup/restore |
| Testing | Bun test runner (`bun test`, 75 tests across 10 suites), Playwright UI inspection, GitHub Actions CI |
| Hosting | Vercel (`api/*.ts` self-contained serverless functions + `vercel.json` security headers) / Vite dev middleware |

---

## Rust Systems & WebAssembly Architecture

CoverCraft features three specialized Rust engines to guarantee deterministic performance, memory safety, and client-side privacy:

```
crates/
  ├── ats_engine/    [WebAssembly]  Sub-millisecond resume tokenizer, keyword alignment & metric density
  ├── fetch_url/     [Native Tokio] SSRF-hardened web posting ingestion with pure-Rust TLS & IP blacklisting
  └── pdf_engine/    [WebAssembly]  Standalone vector PDF 1.4 typesetting & pagination engine
```

1. **`crates/ats_engine` (Client-Side WASM ATS Matcher)**:
   - Compiles to WebAssembly via `wasm-bindgen`.
   - Tokenizes candidate credentials against job requirements in <1 ms directly in browser memory.
   - Computes weighted keyword alignment ratios, flags missing critical requirements, and identifies quantifiable metrics (`%`, `$`, multiplier counts).
   - Paired with a zero-cost TypeScript fallback in `services/atsEngine.ts` for offline test suites and non-WASM runtimes.

2. **`crates/fetch_url` (Native High-Performance SSRF Scraper)**:
   - Built on Rust 2021, `tokio` multi-threaded runtime, and `reqwest` with pure-Rust `rustls-tls` (zero OpenSSL C vulnerabilities).
   - Validates HTTPS scheme and port 443; resolves hostnames and strictly drops loopback, private RFC 1918, link-local, and cloud metadata (`169.254.169.254`) traffic.
   - Features manual 3-hop redirect inspection and 2 MB streaming byte caps, outputting clean, stripped job posting text (≤12k chars).

3. **`crates/pdf_engine` (In-Browser WASM Vector PDF Typesetter)**:
   - Standalone vector PDF 1.4 layout engine compiling to WebAssembly.
   - Formats editorial letters with optical letterpress margins (0.75-inch / 54 pt), font metric calculation, line wrapping, and multi-page page-tree pagination.
   - Generates vector PDF buffers in <10 ms without server round-trips or heavy headless browser binaries.

4. **Rust AST Keyword Auto-Injection & Live Recalculation**:
   - Integrates `crates/ats_engine` with a real-time reactive pipeline in `components/AtsScoreCard.tsx` and `components/InputSection.tsx`.
   - Generates contextual STAR achievement bullets containing missing high-priority keywords and injects them directly under the primary job role in `PROFESSIONAL EXPERIENCE`.
   - Real-time WebAssembly re-tokenization instantly updates the ATS score and match grade upon injection or removal.
   - Features an interactive "Active Injected Lines" badge strip with one-click remove (`✕`) and "Remove All Injected" controls.

---

## Getting started

**Prerequisites:** Bun 1.4+ (or Node.js 20+), a Google OAuth client ID, and a Groq API key (`GROQ_API_KEY`, recommended for fast LPU speeds) and/or an OpenRouter API key (`OPENROUTER_API_KEY`).

```bash
bun install
cp .env.example .env.local   # fill in GROQ_API_KEY, OPENROUTER_API_KEY, and VITE_GOOGLE_CLIENT_ID
bun run dev                  # http://localhost:3000
```

*(npm is fully supported as well via `npm install` and `npm run dev`)*

### Development Parity

In local development, `bun run dev` uses a Vite server middleware to execute the exact same `/api/openrouter` and `/api/fetch-url` handlers as Vercel serverless functions.
- The browser **never** receives `GROQ_API_KEY` or `OPENROUTER_API_KEY` in development or production.
- URL fetching runs server-side in Node/Bun, preventing CORS failures when reading job postings.
- Google tokens are verified through the server middleware.

### Automated Testing

Run the automated test suite covering authentication, SSRF protection, prompts, drafts, and file validation:

```bash
bun test
```

To typecheck:

```bash
bun run typecheck
```

To build for production:

```bash
bun run build
```

---

## Security Model

**Server-enforced protections:**

- **Server Authentication Boundary:** All generation and URL-fetch endpoints require a Google token in the `Authorization: Bearer` header. The server cryptographically validates JWT ID tokens against Google's public JWKS (verifying signature, issuer `accounts.google.com`, clock-skew tolerance, and audience matching), with fallback verification for Google OAuth access tokens via Google's tokeninfo service. Client-side sign-out explicitly calls `google.accounts.id.disableAutoSelect()` to prevent persistent account locking.
- **SSRF Defense:** The URL fetcher parses destination URLs with strict rules: HTTPS scheme only, no URL credentials, standard port 443 only. It resolves hostnames via DNS and blocks loopback (`127.0.0.0/8`, `::1`), private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`, `fc00::/7`), carrier-grade NAT (`100.64.0.0/10`), and cloud instance metadata services (`169.254.169.254`). Redirects are followed manually (max 3) and re-validated at each hop.
- **AI Proxy Hardening:** Arbitrary `messages` arrays or client-supplied `system` prompts are rejected. Prompts are generated server-side using fixed templates that treat candidate resumes and job descriptions as untrusted data enclosed in XML tags. System instructions explicitly command the model to ignore prompt-injection attempts and ground all candidate claims strictly in the resume.
- **Secret Isolation:** `GROQ_API_KEY` and `OPENROUTER_API_KEY` are strictly confined to server-side runtime and are never bundled into the client build.
- **HTTP Security & CSP Headers (`vercel.json`):** Enforces `Content-Security-Policy` (`'wasm-unsafe-eval'`, Google Identity/FedCM/One Tap, Google Fonts, optional Supabase, `blob:` PDF workers, `form-action 'self' https://www.overleaf.com`, `object-src 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`), `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.
- **Rate Limiting:** Protects endpoints against abuse with sliding-window quotas per verified user `sub` and per IP address. Live `api/openrouter.ts` and `api/fetch-url.ts` both use Upstash Redis / Vercel KV REST pipelines (`UPSTASH_REDIS_REST_*` or `KV_REST_API_*`) with graceful in-memory fallback.
- **Client-Side Document Privacy:** Uploaded PDF, DOCX, and `.tex` files are parsed in-memory in the browser. Original files are never uploaded to any server; only extracted text is sent on generate. Drafts live in browser `localStorage` (and Job Tracker / Resume Vault in `IndexedDB`) with multi-tab sync and JSON backup/restore, never sent to a cloud database.

---

## Status & Limitations

- **Single-tenant / local-first storage:** Drafts live in browser `localStorage` with atomic writes (`saveDraftItem`), quota protection, and JSON backup export/import, and do not sync to a remote cloud database.
- **Free-tier upstream models:** Upstream models on Groq and OpenRouter free tiers can occasionally hit burst rate limits, mitigated by 18s timeouts and multi-provider automatic fallback.
- **Factuality assistance:** The app uses defensive prompt grounding and an interactive checklist, but users should always review letters before submitting.

---

## Docs

Root `README.md` is the single universal README in this repository (all nested READMEs were removed).

| Path | Purpose |
|---|---|
| [`PROJECT-INFO.md`](PROJECT-INFO.md) | Technical architecture, security contract, design system, and project reference |
| [`UI-DESIGN-LANGUAGE.md`](UI-DESIGN-LANGUAGE.md) | Injectable Liquid Glass & editorial design language, tokens, optical recipes, and microcopy standard |
| [`AGENTS.md`](AGENTS.md) | Repository workflow conventions, versioning schema, and invariants |
| [`COMMIT-HISTORY.md`](COMMIT-HISTORY.md) | Chronological versioned commit log (`2.0.0` → current) and `Next version` tracker |
| [`docs/assets/`](docs/assets/) | Light and dark mode showcase screenshots referenced above |
| [`docs/supabase-schema.sql`](docs/supabase-schema.sql) | Optional Postgres + `pgvector` schema & RLS policies for opt-in cloud sync |
| [`docs/microservices/`](docs/microservices/) | Optional drop-in blueprints for external FastAPI embeddings & Rust/Tectonic LaTeX microservices |
| [`docs/bugs-and-fixes/`](docs/bugs-and-fixes/) | Reusable bug-fix registry protocol and starter template kit |
| [`docs/sandbox-browser/`](docs/sandbox-browser/) | Headless Playwright reference kit (active script: [`scripts/inspect-ui.cjs`](scripts/inspect-ui.cjs)) |

---

## License

All rights reserved — see [LICENSE](LICENSE).

<sub>Built by [ABu](https://github.com/abustark).</sub>
