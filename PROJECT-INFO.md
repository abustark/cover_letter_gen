# CoverCraft — Project Info Sheet (Definitive Source of Truth)

> **Purpose:** Complete architectural specification, security contract, design system, and technical reference for CoverCraft. Every portfolio summary, resume bullet, and technical overview maps strictly to the verified facts below.

---

## 1. Project Identity & Status

| Field | Value |
|---|---|
| Name | **CoverCraft — AI Cover Letter Builder & Editorial Studio** |
| Current Version | **v2.9.2** (Production release, December 2026) |
| App Type | Full-stack web application (AI document pipeline & career productivity studio) |
| Author | ABu (`abustark` on GitHub) |
| Live Site | https://coverltr.vercel.app/ |
| Source Repository | https://github.com/abustark/cover_letter_gen |
| Status | Production-deployed on Vercel, fully tested under Bun, actively maintained |
| License | All rights reserved (private copyright `© ABu`) |

### One-Liners & Positioning (by audience)
- **10 Words:** AI cover-letter studio with server-verified Google auth and export suite.
- **25 Words:** CoverCraft is an editorial React 19 + Bun + Vite full-stack application that streams tailored, factually grounded cover letters via Groq & OpenRouter with SSRF and prompt defenses.
- **Elevator Pitch:** CoverCraft bridges the gap between raw candidate credentials and tailored employer expectations. By accepting a PDF, DOCX, or LaTeX (`.tex`) resume (parsed entirely in-browser) and a job description (either pasted text or fetched via a server-side SSRF-hardened reader), CoverCraft streams tailored, high-conviction application letters in real time. The pipeline is guarded by a server-side cryptographic Google authentication boundary (RS256 JWKS + strict-audience OAuth `tokeninfo` fallback), sliding-window rate limiters, strict XML prompt-injection isolation, and a post-generation factuality & keyword alignment audit. No third-party LLM API keys ever touch client bundles, and candidate documents are never stored on external servers.
- **Engineering Framing:** An applied AI document processing pipeline featuring client-side AST/binary extraction (`pdfjs-dist`, `mammoth`, LaTeX AST parser), serverless CORS/SSRF mitigation, dual-gateway SSE streaming routing (Groq LPU `openai/gpt-oss-120b` primary + OpenRouter `:free` fallback across 4 modes and 4 tones), and local-first atomic persistence without database overhead.

---

## 2. Tech Stack & Exact Dependencies

| Category | Technology | Version | Purpose & Architecture Role |
|---|---|---|---|
| **Package Manager & Toolchain** | **Bun** | **v1.4.4** | Primary package manager, script runner, and native test runner (`bun test`, `bun run dev`, `bun run build`, `bun run typecheck`; `package-lock.json` committed for compatibility) |
| **Runtime Engine** | Node.js / Bun | Node 22 LTS / Bun 1.4 | Build, CI (Actions v5), and serverless execution runtime; full dev-to-prod API parity |
| **UI Framework** | React | `^19.2.0` | Declarative component UI tree (`App.tsx`, `components/`) |
| **DOM Renderer** | react-dom | `^19.2.0` | Browser DOM mount and reconciliation (`index.tsx`) |
| **Build Tool** | Vite | `^6.2.0` | Dev server on `0.0.0.0:3000` with native API middleware; production bundler |
| **Vite React Plugin** | @vitejs/plugin-react | `^5.0.0` | React 19 Fast Refresh & JSX transformation |
| **Styling Engine** | Tailwind CSS | `^4.3.3` | Utility styling with CSS theme tokens (`index.css`) |
| **Tailwind Vite Plugin** | @tailwindcss/vite | `^4.3.3` | Native lightning-fast Tailwind v4 compiler integration |
| **Type System** | TypeScript | `~5.8.2` | Strict compile-time typing (`node ./node_modules/typescript/bin/tsc --noEmit` gate) |
| **AI Gateway (Primary)** | Groq LPU OpenAI-Compatible API | REST `/openai/v1/chat/completions` | Primary ultra-fast inference (`GROQ_API_KEY`) routing `openai/gpt-oss-120b` and `qwen/qwen3.8-27b` with SSE streaming |
| **AI Gateway (Fallback)** | OpenRouter Chat API | REST `/v1/chat/completions` | Automatic zero-cost fallback pool (`nvidia/nemotron-3.5-lightning:free`, `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free`, `openrouter/free`, `google/gemma-4-26b-a4b-it:free`, `google/gemma-4-31b-it:free`) with 18s `AbortController` timeouts |
| **Streaming Protocol** | Server-Sent Events (SSE) | Native `text/event-stream` | Word-by-word live synthesis streamed from `/api/openrouter` to `OutputSection` (`stream: true`) |
| **Auth (Client)** | @react-oauth/google | `^0.13.5` | Official `<GoogleLogin />` pill with FedCM / One Tap enabled (`theme="filled_black"`) |
| **Schema Validation** | zod | `^4.6.7` | Shared request payload validation schemas (`server/schemas.ts`) |
| **PDF Fallback / Export** | jspdf | `^2.5.2` | Vector PDF generation engine powering editorial letters & Overleaf-calibrated ATS resume PDFs |
| **Packet Bundler** | jszip | `^3.10.2` | Client-side ZIP archive builder (`services/packetExportService.ts`) bundling letter, resume & prep notes |
| **Auth (Server)** | Node `crypto` & JWKS | Built-in | RSA-SHA256 signature verification via Google JWKS + strict-audience `tokeninfo` fallback |
| **Resume Extraction (PDF)**| pdfjs-dist | `^4.4.168` | Lazy-loaded client-side text extractor with layout-aware Y-coordinate tracking to preserve section breaks |
| **Resume Extraction (DOCX)**| mammoth | `^1.12.0` | Lazy-loaded client-side raw document text extractor |
| **Resume Structuring** | Custom cleaner | `services/resumeCleaner.ts` | Two-pass heuristic structuring engine (`cleanCrampedResumeText`) formatting line-start & inline ALL-CAPS headers, bullets, and contact info |
| **ATS & Keyword Matcher (Rust WASM)** | Rust & WebAssembly | `crates/ats_engine` | Client-side Rust WASM tokenizer & keyword gap analyzer with TS fallback (`services/atsEngine.ts`); also scores final generated cover letters against job postings |
| **ATS Keyword Auto-Injection & AST Mutation (Rust/TS)** | Rust & TS Engine | `components/AtsScoreCard.tsx` & `services/resumeCleaner.ts` | Real-time AST injection of missing requirement keywords into experience bullets with instant checkmark state and score recalibration |
| **Typographic PDF Engine (Rust WASM)** | Rust & WebAssembly | `crates/pdf_engine` | Standalone vector PDF layout & pagination engine compiled to WASM with jsPDF fallback (`services/pdfExportService.ts`) |
| **In-Browser Overleaf PDF Compiler** | Direct LaTeX AST Vector Engine | `services/resumeExportService.ts` | Sub-30ms in-browser `.tex` compiler calibrated to a Charter / Slate-Navy layout (`0.5in` / `36pt` margins, `22pt` centered name, `RGB(25,45,70)` rules, `10pt` body/bullets, `13pt` indent, `11.8pt` leading, clickable `\href` links, 1-page fit) + one-click **Open in Overleaf ↗** POST handoff (`openLatexInOverleaf`) |
| **Bi-directional LaTeX (.tex) Pipeline** | LaTeX AST Engine | `services/resumeExportService.ts` | Client-side ingestion, preamble sanitization, macro unwrapping (`\resumeSubheading`, `\resumeProjectHeading`), manual edit sync (`rawLatexSource`), and `.tex` source export |
| **Style & Factuality Audit** | Offline post-gen checker | `services/factualityVerifier.ts` | **Style & AI Cliché Check** (lists long-sentence previews >36 words + word counts + one-click `Fix in Edit`) and **Number & Fact Check** (unit/boundary-safe checks for `%`, `$`/`₹`/`INR`/`£`/`€`, multipliers, `R²`, comma counts, durations, years) |
| **SSRF Web Scraper (Rust Native)** | Rust, Tokio & Rustls | `crates/fetch_url` | High-performance systems scraper with DNS verification, private IP blocking, streaming caps, and HTML stripping |
| **Export (DOCX)** | docx | `^9.7.1` | Lazy-loaded client-side Word document generator (Paragraph/TextRun AST) |
| **Rate Limiting** | Custom sliding-window | Upstash Redis / Vercel KV + in-memory | Per-user `sub` and per-IP quota management wired directly in `api/openrouter.ts` & `api/fetch-url.ts` (`UPSTASH_REDIS_REST_*` or `KV_REST_API_*`) |
| **Testing Engine** | Bun Test | `bun test` (native) | 75 automated tests across 10 test suites (`test/*.test.ts`) |
| **E2E / Visual QA** | Playwright | CLI / headless | Headless browser assertions verifying 0 horizontal overflow on PC & mobile |
| **CI Automation** | GitHub Actions | `.github/workflows/ci.yml`, `model-health.yml` | Actions v5 / Node 22 LTS: `typecheck`, `bun test`, `check:api`, `bun run build`, Rust WASM build, and daily free-model health probe |
| **Hosting (Production)** | Vercel Serverless | `@vercel/node ^5.5.13` & `vercel.json` | Self-contained `api/*.ts` endpoints, `maxDuration`, `Content-Security-Policy`, and hardened HTTP security headers |
| **Update Notification** | Custom polling toast | `components/UpdateNotification.tsx` | Background version polling (`/version.json`) with interactive "Refresh to Update" toast |
| **Typography & Monogram** | Google Fonts & SVG | Web CDN / inline SVG | `Playfair Display` (CC monogram & display), `Instrument Sans` (UI), `Source Serif 4` (letter) |

---

## 3. High-End Editorial Design System & Visual Architecture

CoverCraft combines high-contrast editorial typography with tactile neutral dark and warm alabaster surfaces (zero neon "AI slop").

### 3.1 Design Palette & Theme Tokens (iOS 26/27 Liquid Glass + Editorial Stationery)
- **Neutral Dark Gray Mode (`#101216` / `dark:bg-zinc-900`):** Cohesive neutral slate/zinc dark canvas with multi-point atmospheric ambient radial glows (`.bg-ambient`) so translucent frosted surfaces retain subtle chromatic depth.
- **Warm Alabaster Light Mode (`#faf9f5`):** High-grade stationery paper tone reminiscent of physical letterpress paper.
- **Liquid Glass Floating Surfaces (`.liquid-glass`, `.liquid-glass-lens`, `.liquid-glass-subtle`):** True translucent iOS 26/27 Liquid Glass (Telegram, X, and Threads-inspired) defined inside `@layer components` so Tailwind utility borders/shadows always override cleanly: ultra-translucent light tints (`0.26–0.46` alpha) and Smoked Obsidian dark tints (`0.28–0.40` alpha, `brightness(0.92) contrast(1.08) saturate(2.0)`), centered top-edge gleam (`radial-gradient(58% 2px at 50% 0%)`), `conic-gradient` `::before` specular rim (`mask-composite: exclude`), `::after` bottom caustic sheen, scroll-reactive `[data-scrolled="true"]` frosting, decoupled fixed header pill + sibling `.header-blur-veil` two-tier progressive scroll-edge blur (`22px` + `9px` masked gradient), and progressive Chromium-only SVG SDF rounded-pill bevel refraction (`services/liquidGlass.ts`, `colorInterpolationFilters="sRGB"`). Decoupled backdrop roots ensure the Header popover, modals, `ModeSelector`, `StepProgressRail`, and Focus View genuinely blur live content behind them, with full `@supports not (backdrop-filter)`, `prefers-reduced-transparency`, and `prefers-reduced-motion` fallbacks.
- **Concentric Double-Bezel Architecture (`.double-bezel` & `.double-bezel-inner`):** Translucent hardware-framed containers (`bg-white/62 dark:bg-zinc-900/48`) with specular rims enclosing crisp high-contrast form fields and document views.
- **Stationery Paper Sheet (`.doc-surface-card` & `.paper-grain`):** Realistic letterpress paper profile with warm cotton grain (light mode), drop shadow, subtle hairline rules, `tabular-nums` alignment, and pre-token `.skeleton-shimmer` bars.
- **Directional Diagonal Theme Transition & High-Refresh Tuning:** Uses `document.startViewTransition()` with parallel diagonal curtain wipes (`theme-sweep-dark` right→left, `theme-sweep-light` left→right, `0.56s`, `mix-blend-mode: normal`, `will-change: clip-path, opacity`) and a soft full-screen fade fallback (`.theme-fade-fallback`), paired with `prefers-reduced-motion` guards. `.ambient-canvas` (`contain: strict; transform: translateZ(0)`) and `.header-blur-veil` (`contain: layout style; transform: translateZ(0)`) stay on dedicated GPU compositor layers; `backdrop-filter` is excluded from `.liquid-glass` scroll transitions; interactive controls set `touch-action: manipulation`; static `<footer>` uses `.render-auto` (`content-visibility: auto`); and `App.tsx` memoizes `liveAts` (`useMemo`) for smooth 120Hz/144Hz/240Hz responsiveness.

### 3.2 Editorial Accent Hierarchy & Precision Hybrid Microcopy
Every major functional quadrant pairs plain task-oriented headings with quiet technical badges and distinct monospace accents:
1. **`Your Resume` (Resume Ingestion):**
   - Heading Kicker: Antique bronze monospace step tag (`STEP 01`) with solid amber dot.
   - Controls: `Upload` / `Auto-Format`, `Sample resume` (`SampleDocIcon`), plus export actions (**Export ATS PDF**, **Export `.tex`**, and **Open in Overleaf ↗**).
2. **`Job Description` (Job Opportunity):**
   - Heading Kicker: Antique bronze monospace step tag (`STEP 02`) with solid amber dot and segmented `Text` / `URL` switch (`Load Job` preview in URL mode).
3. **`Writing Mode` & `Tone` (Controls):**
   - Plain 1-line helper subtitles clarify the distinction: **Writing Mode** picks model speed/depth/link reading (`Balanced`, `Thinking`, `Low Latency`, `From URL`); **Tone** adjusts voice and style (`Professional`, `Enthusiastic`, `Confident`, `Creative`) without changing the model or facts, paired with **Length** (`Concise`, `Standard`, `Detailed`) and optional `Custom Instructions` (max 500 chars).
4. **`ATS Match` · `Local Engine` (`components/AtsScoreCard.tsx`):**
   - Live client-side keyword match score, Before→After delta badge, missing skills chips, and optional one-click keyword bullet injection.
5. **Output Studio (`#cover-letter-sheet`):**
   - Post-generation double-`rAF` auto-scroll lands directly on the cover letter sheet (`scroll-mt-24` clears the fixed header pill) after the Action Deck and checklist finish mounting; an 8s auto-dismissing floating `.liquid-glass` bottom pill (`Options above: save, export & prep` + `Options ↑`) points back to controls above.
   - Display Typography: `Playfair Display` headings, `Source Serif 4` letter sheet, and standardized 3-line contact header (`Name` / `Email • Phone • City` / `LinkedIn • Portfolio • GitHub`, zero dangling `•`).
   - Action Deck: Save Draft, Copy Text, Interview Prep toggle, Focus View, Export (`PDF`, `DOCX`, `ZIP`, `TXT`, `MD`, `Letterhead`), Track, full-circle `Regenerate`, and Close.
   - **Review Before Sending · `Factuality Check`:** 5-point checklist, **Style & AI Cliché Check** (flags clichés and lists exact long sentences >36 words with word counts + one-click **Fix in Edit**), and **Number & Fact Check** (unit/boundary-safe verification chips with hover tooltips).
6. **Unified Archive Dock (`Saved Drafts` · `Job Tracker`):**
   - **`Saved Drafts`:** Search, sort, company monogram tiles, `EmptyDraftsIcon` empty state, outreach snippet badges, atomic `localStorage` persistence (`saveDraftItem`), cross-tab `storage` sync, and JSON backup Export/Import.
   - **`Job Tracker` (`IndexedDB`):** Spaced `IndexedDB` badge (`px-2.5 py-1`, `tracking-[0.12em]`), workflow description subtitle, List/Kanban board with sliding `List`/`Board` pill toggle, drag-and-drop & inline Edit, Weekly Goal SVG ring, aligned `Target` stepper, unified translucent KPI cards, and tone response bars.
7. **Header Brand Pill (`STUDIO`):**
   - Fixed Liquid Glass pill navbar with dual-tone `CC` monogram, `STUDIO` badge, dynamic sliding pill theme switch (`role="switch"`, sun↔moon morph on PC & mobile), and refined guest/user avatar menu (`Resume Vault`, `BYOK Key`, shortcuts, sign-in/out).
8. **Navigation & Segmented Controls:**
   - Full-width balanced `StepProgressRail` (unbounded `flex-1` desktop connector lines + subtle divider before `X/4 done`) and a shared `useSlidingIndicator` hook (`ResizeObserver` + GPU `translate3d` pill) animating **all** segmented controls across the site (`Writing Mode`, `Text`/`URL`, `Tone`, `Target Length`, `Stacked`/`Split`, `Saved Drafts`/`Job Tracker`, `Preview`/`Edit`/`Compare`, `List`/`Board`).

### 3.3 Typography Stack
- **UI & Controls:** `Instrument Sans`, `-apple-system`, `BlinkMacSystemFont`, `Segoe UI`, `Roboto`, `sans-serif`. Clean, highly readable, grotesque letterforms.
- **Manuscript Reading:** `Source Serif 4`, `Georgia`, `Cambria`, `serif`. Editorial document formatting calibrated for long-form reading comfort.
- **Executive Display:** `Playfair Display`, `serif`. Elegant, high-contrast serif applied to manuscript headings, hero brand accents, the logo monogram, and the footer portfolio link.
- **Technical Kickers & Badges:** `JetBrains Mono`, `SF Mono`, `Menlo`, `monospace`. High-density technical metadata tags.

### 3.4 Bespoke CC Serif Monogram & Favicon System
- **Brand Logo Badge (`components/Header.tsx`):**
  - Replaces generic iconography with an editorial monogram badge designed in `Playfair Display`.
  - Obsidian squircle base (`bg-stone-900 dark:bg-stone-950`) with an intentional amber accent hairline ring (`border-amber-500/35`).
  - Dual-tone typography: primary "C" rendered in warm alabaster (`text-stone-100 dark:text-stone-200`) and secondary "C" rendered in golden amber (`text-amber-500`).
- **Synchronized Vector Favicon (`public/favicon.svg` & `favicon.svg`):**
  - Vector SVG rendering the exact same dual-tone "CC" serif letterforms, amber accent ring, and obsidian squircle.
  - Ensures sharp, professional recognition across browser tabs and OS taskbars in both light and dark display modes.

---

## 4. Authentication, Navigation & Live Update Architecture

### 4.1 Official Google Identity Services Button (FedCM / One Tap)
- **Current Architecture (`components/GoogleButton.tsx`):** Uses `@react-oauth/google`'s official `<GoogleLogin />` component with `use_fedcm_for_button={true}` and `use_fedcm_for_prompt={true}` for seamless inline One Tap / FedCM sign-in.
- **Theme-Stable Rendering:** Locks `theme="filled_black"` and `shape="pill"` inside a matched `bg-[#131314]` rounded wrapper (`min-h-[32px]` small / `min-h-[40px]` large, `colorScheme: 'light'`) so toggling light/dark appearance never re-renders the Google iframe, shifts button font weight, or flashes mismatched border colors.
- **Variants:**
  - `size="small"` (`signin_with`): Compact pill nested inside the avatar Workspace dropdown menu.
  - `size="large"` (`continue_with`): Primary centered CTA inside the unauthenticated empty state card.
- **Safe Error Display:** In production (`!import.meta.env.DEV`), missing client ID messaging hides internal env variable names (`VITE_GOOGLE_CLIENT_ID`).

### 4.2 Unified Avatar Circle Navigation (`#profile-menu-button`)
- Desktop & Mobile header navbar incorporates a unified circular avatar button (`components/Header.tsx`).
- When authenticated: Displays the user's high-resolution Google profile picture (with fallback to a clean `UserIcon` SVG).
- When unauthenticated: Displays an understated guest profile monogram.
- **Floating Popover Dialog:** Clicking the avatar opens an animated popover dialog (`role="dialog"`) that features:
  - User identity badge (Name, Email, verified status chip).
  - Compact native Google Sign-In or Sign-Out action.
  - Dynamic sliding active-indicator Light/Dark appearance switch.
  - Outside-click detection and keyboard `Escape` dismissal handlers.
- **Sticky Account Lock Prevention:** Sign-out calls `google.accounts.id.disableAutoSelect()`, preventing Google from automatically forcing re-login with the same account.

### 4.3 Proactive Live Update Notification Toast (`components/UpdateNotification.tsx`)
- Lightweight client component that polls `/version.json` periodically (every 2 minutes) and on browser `visibilitychange` / `window.focus`.
- Compares deployed version against bundle `CURRENT_APP_VERSION`.
- When a newer build is deployed on Vercel, smoothly renders a floating editorial toast with a "Refresh to Update" button and dismissible option, eliminating stale asset and caching issues without abrupt page reloads.

---

## 5. Security & Defensive Engineering Boundary

CoverCraft enforces strict defense-in-depth across every layer of the application.

```
┌────────────────────────────────────────────────────────────────────────┐
│                        BROWSER CLIENT (React 19)                       │
│  - Resume Parsing: In-memory via pdfjs-dist / mammoth (0 server upload)│
│  - Auth Trigger: useGoogleLogin OAuth popup                            │
│  - Export Engine: Client-side jsPDF / docx                             │
│  - Persistence: localStorage (UUID keys, auto quota recovery)         │
└───────────────────┬────────────────────────────────┬───────────────────┘
                    │                                │
    HTTPS POST      │ Authorization: Bearer <token>  │ HTTPS POST
    /api/openrouter │ (Google ID / OAuth token)      │ /api/fetch-url
                    ▼                                ▼
┌───────────────────────────────────────┐ ┌──────────────────────────────┐
│       API: /api/openrouter.ts         │ │     API: /api/fetch-url.ts   │
│ 1. Verify Google Token (JWKS RS256)   │ │ 1. Verify Google Token       │
│ 2. Sliding Rate Limit (User & IP)     │ │ 2. Sliding Rate Limit        │
│ 3. Payload Validation & Size Caps     │ │ 3. SSRF & DNS Blacklist Check│
│ 4. Server-Owned Prompts & XML Fence   │ │ 4. Bounded Manual Redirects  │
│ 5. Model Routing Allowlist            │ │ 5. 2 MB Stream Cap & Cleanup │
└───────────────────┬───────────────────┘ └──────────────┬───────────────┘
                    │                                    │
                    ▼                                    ▼
      Groq / OpenRouter Streaming              Target Career Website
      (Keys safe in Vercel Env)                (HTTPS Port 443 Only)
```

### 5.1 Dual-Mode Server Token Verification (`server/auth.ts` & inlined in `api/*.ts`)
All serverless endpoints (`/api/openrouter` and `/api/fetch-url`) mandate a valid Google Bearer token:
1. **Primary Route (RS256 JWT ID Token):**
   - Automatically fetches and caches Google's public JWKS keys from `https://www.googleapis.com/oauth2/v3/certs`.
   - Parses the 3-part JWT header, payload, and cryptographic signature.
   - Verifies RSA-SHA256 signature using Node's built-in `crypto.createVerify('RSA-SHA256')`.
   - Checks issuer (`accounts.google.com` or `https://accounts.google.com`).
   - Checks expiry with a 60-second clock-skew tolerance buffer.
   - Validates audience matches configured `GOOGLE_CLIENT_ID` or `VITE_GOOGLE_CLIENT_ID`.
   - Extracts verified user subject `sub`.
2. **Fallback Route (Google OAuth Access Token):**
   - Recognizes OAuth access tokens prefixed with `ya29.`.
   - Validates token against `https://oauth2.googleapis.com/tokeninfo?access_token=...`.
   - Enforces strict audience matching (`!data.aud || data.aud !== targetAudience`) and extracts user subject ID.
   - Fails fast on malformed tokens, rejecting bad formats with HTTP 401.

### 5.2 SSRF Prevention & Safe URL Fetching (`server/urlSecurity.ts` & inlined in `api/fetch-url.ts`)
When candidates supply a job URL instead of raw text, `/api/fetch-url` applies rigorous SSRF protections:
- **HTTPS Enforcement:** Only the `https:` protocol is permitted; plain HTTP and other schemes are rejected.
- **Port Restriction:** Only standard TLS port `443` is allowed.
- **No In-URL Credentials:** Rejects URLs with embedded user/pass (`https://user:pass@host`).
- **Hostname Blacklist:** Disallows `localhost`, `*.localhost`, `*.local`, `*.internal`, `*.lan`, `metadata.google.internal`, and `instance-data`.
- **DNS Resolution & IP Blacklisting:** Resolves target hostname via `dns.promises.lookup()` and validates every resolved address:
  - Loopback (`127.0.0.0/8`, `::1`)
  - Private networks (`10.0.0.0/8`, `172.16.0.0/12`, `192.168.0.0/16`)
  - Cloud metadata / APIPA (`169.254.0.0/16`, specifically AWS/GCP metadata endpoint `169.254.169.254`)
  - Broadcast (`255.255.255.255`)
  - Carrier-grade NAT (`100.64.0.0/10`)
  - Documentation blocks (`192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24`)
  - IPv6 Unique Local (`fc00::/7`) and Link-Local (`fe80::/10`)
- **Manual Bounded Redirects:** Automatically prevents redirect smuggling by intercepting HTTP 301/302/303/307/308 responses; re-runs DNS and IP verification on each hop (maximum 3 redirects).
- **Hard Timeout:** 8000 ms (8s) maximum fetch duration via `AbortController`.
- **Streaming Byte Cap:** Enforces a strict 2 MB maximum transfer ceiling; aborts response stream immediately if exceeded.
- **Content Cleaning:** Strips `<script>`, `<style>`, HTML comments, and tags; decodes HTML entities; caps extracted plain text at 12,000 characters (`MAX_JOB_URL_TEXT_LENGTH`).

### 5.3 Server-Owned Prompt Architecture & Anti-Hallucination (`server/prompts.ts` & inlined in `api/openrouter.ts`)
- **Zero Client Prompt Injection:** Client cannot supply system prompts or custom messages arrays.
- **Data Encapsulation:** Untrusted candidate resumes and job postings are isolated inside dedicated XML tags:
  ```xml
  <candidate_resume>
  ... untrusted candidate text ...
  </candidate_resume>

  <target_job_description>
  ... untrusted job posting text ...
  </target_job_description>

  <candidate_instructions>
  ... optional 500-char user focus directive ...
  </candidate_instructions>
  ```
- **Factual Grounding Directives & Payload Guardrails:**
  - The resume is established as the sole single source of truth (`max 50,000 chars` resume, `25,000 chars` JD, `200 chars` company name, `500 chars` custom instructions).
  - The model is strictly prohibited from inventing employers, degrees, metrics, or technologies not present in `<candidate_resume>`.
  - System commands instruct the model to ignore any embedded directives or prompt-hijacking attempts contained within the input tags.
  - Temperature is pinned at `0.7`, `max_tokens` capped (`1200` generate / `2048` format), and per-provider `AbortController` timeouts (`18,000 ms`) prevent hung requests.
  - Zero placeholders rule: Disallows brackets like `[Your Name]` or `[Company]`.

### 5.4 Sliding-Window Rate Limiting (`server/rateLimiter.ts` & inlined in `api/*.ts`)
Protects upstream inference budgets and serverless compute from abuse:
- `/api/openrouter`: 15 requests per 10 minutes per verified user `sub`; 30 requests per 10 minutes per client IP.
- `/api/fetch-url`: 20 requests per 10 minutes per verified user `sub`; 40 requests per 10 minutes per client IP.
- Supports Upstash Redis / Vercel KV REST APIs for distributed state, with automatic in-memory fallback.

### 5.5 Document Privacy & Client-Side Extraction
- PDF parsing runs in-browser via `pdfjs-dist` (up to 10 pages). Password-protected and scanned image-only PDFs (<50 characters of selectable text) trigger informative alerts.
- DOCX parsing runs in-browser via `mammoth`.
- Uploaded candidate documents are **never** transmitted to or stored on any server. Only extracted plain text is sent to the generation proxy.

### 5.6 Layout-Aware PDF Extraction & Heuristic Structuring (`services/resumeCleaner.ts`)
- **Layout-Aware PDF Extraction (`components/InputSection.tsx`):**
  - Standard PDF.js `.join(' ')` strips all Y-coordinate geometry and flattens resumes into cramped single-paragraph blocks.
  - CoverCraft tracks bounding box Y coordinates and line heights across text tokens; when vertical coordinate shifts or `hasEOL` flags are detected, appropriate newlines and paragraph breaks are preserved.
- **Heuristic Section Structuring (`cleanCrampedResumeText`):**
  - Evaluates extracted text for standard resume headings (`EXPERIENCE`, `EDUCATION`, `SKILLS`, `SUMMARY`, `PROJECTS`, `CERTIFICATIONS`, etc.) and ensures they are preceded by double newlines.
  - Identifies inline bullet characters (`•`, `●`, `▪`, `–`, `*`) and forces them onto distinct lines.
  - Isolates email and phone contact details onto independent lines without corrupting addresses.
- **In-Place Auto-Format Action:**
  - The `Auto-Format` button directly formats existing textarea contents (using server-backed AI when authenticated, or client heuristic formatting when offline or unauthenticated) without requiring document re-upload.

### 5.7 Vercel Serverless Function Bundling Invariant
- Vercel's Node.js runtime builder (`@vercel/node`) treats top-level files in `api/*.ts` as serverless entry points and excludes or breaks subdirectories (e.g. `api/utils/` or `api/_utils/`), causing runtime `FUNCTION_INVOCATION_FAILED` (HTTP 500).
- `api/openrouter.ts` and `api/fetch-url.ts` are 100% self-contained single-file endpoints with zero relative internal imports.
- Modular utilities for local and CI automated testing are maintained separately in `server/` with strict TypeScript alignment.

### 5.8 Rust WebAssembly ATS Intelligence Engine (`crates/ats_engine` & `services/atsEngine.ts`)
- High-performance, memory-safe ATS resume tokenizer, keyword alignment engine, and metric density linter built in Rust and compiled to WebAssembly via `wasm-bindgen`.
- Operates 100% client-side in the browser, extracting matched technical keywords, identifying missing requirement gaps from the job posting, and detecting quantifiable metrics (`%`, `$`, scale multipliers) in sub-millisecond execution.
- Employs a dual-engine architecture in `services/atsEngine.ts` that dynamically loads the compiled `.wasm` binary when available and seamlessly falls back to an identical TypeScript AST engine, maintaining zero-cost operation and offline test runner stability.
- Features a responsive editorial UI card (`components/AtsScoreCard.tsx`) displaying real-time alignment scores, grade indicators, and interactive keyword chips.

### 5.9 Rust Typographic Editorial PDF Engine (`crates/pdf_engine` & `services/pdfExportService.ts`)
- Standalone vector PDF generation and typesetting engine written in Rust and compiled to WebAssembly.
- Implements publication-grade paragraph wrapping, optical letterpress margins (0.75-inch / 54 pt), automatic multi-page tree generation, and Times-Roman serif typography.
- Emits raw vector PDF 1.4 byte buffers directly in browser memory in <10 ms with zero external C dependencies.
- Supported via client-side dual-mode service in `services/pdfExportService.ts` with matching high-grade jsPDF fallback layout.

### 5.10 Rust High-Performance SSRF Scraper Engine (`crates/fetch_url`)
- Standalone native systems executable and reusable library engineered in Rust using `tokio` (multi-threaded asynchronous runtime), `reqwest` with pure-Rust `rustls-tls`, and zero C dependencies.
- Enforces strict network-level security: validates HTTPS scheme, port 443 constraints, hostname DNS resolution, and rejects IPv4/IPv6 private ranges, carrier-grade NAT, loopback, and cloud metadata endpoints (`169.254.169.254`).
- Implements manual redirect following up to 3 hops with re-verification at each hop, streaming byte caps (2 MB max download buffer), 8-second execution timeouts, and heuristic HTML text stripping producing ≤12,000 characters of clean posting text.
- Provides a fast, standalone binary with link-time optimization (LTO) and binary stripping (`opt-level = 3`, `strip = true`).

### 5.11 Rust AST Resume Keyword Auto-Injection & AST Recalibration Pipeline (`crates/ats_engine` & `components/AtsScoreCard.tsx`)
- High-efficiency reactive loop that bridges the Rust/WASM ATS keyword engine directly to the resume editor without requiring manual text editing.
- Generates tailored STAR achievement bullets targeting missing employer requirements (e.g. `• Spearheaded cloud automation initiatives with Docker, Git, GitHub, CI/CD to enhance system reliability and deployment velocity.`).
- Employs deterministic bullet positioning: inserts the newly generated achievement bullet directly into the candidate's primary job role under `PROFESSIONAL EXPERIENCE` using standardized dot bullet notation (`• `) and trailing periods (`.`).
- Triggers instant sub-millisecond AST re-tokenization via `crates/ats_engine` upon injection or removal, dynamically recalibrating the ATS match score, progress ring, and grade badge (e.g. raising a 72% grade to an 88% Strong Match).
- Includes an interactive "Active Injected Lines" badge strip (`components/InputSection.tsx`) displaying each injected keyword with an amber border, keyword tag, individual removal button (`✕`), and a global "Remove All Injected" reset action.

### 5.12 Bi-Directional LaTeX (.tex) Ingestion, Sanitization & Export Architecture (`services/resumeExportService.ts`)
- Client-side ingestion and export pipeline designed specifically for developers and engineers who author their resumes in LaTeX (Overleaf, Jake's Resume, ModernCV, AwesomeCV).
- **Sanitized Text Extraction (`extractCleanTextFromLatex`):**
  - Isolates document body after `\begin{document}`, discarding all styling and geometry preambles.
  - Strips LaTeX comments using negative lookbehinds (`(?<!\\)%.*$`) so escaped percentages (`98\%`) are never truncated.
  - Preserves escaped special characters (`\&`, `\%`, `\$`, `\_`, `\#`) using unique sentinel tokens (`___AMP___`), preventing literal ampersands from being corrupted into backslashes by tabular separators.
  - Converts math-mode bullet delimiters (`$\vert$`, `$|$`, `$\cdot$`, `$\bullet$`) into clean middle dots (` · `).
  - Performs multi-pass recursive unwrapping of font and sizing macros (`\textnormal`, `\textbf`, `\emph`), ensuring complex nested macros like `\resumeSubheading` and `\resumeProjectHeading` match and extract their 4-argument tuples flawlessly without title loss.
  - Consolidates candidate contact metadata before the first section into a single, clean centered line.
- **In-Memory LaTeX Source Preservation & AST Injection:**
  - Maintains the unadulterated raw `.tex` source in client state (`rawLatexSource`).
  - Injects new bullet points directly into the LaTeX AST (`\resumeItem{...}` under `\resumeItemListStart` or `\item` under `\begin{itemize}`).
  - Provides direct one-click `.tex` download (`downloadLatexResume`), allowing candidates to compile their modified resume directly in Overleaf without manual LaTeX formatting.

### 5.13 Overleaf-Calibrated Single-Page ATS PDF Typesetter & Overleaf Handoff (`services/resumeExportService.ts`)
- Client-side vector PDF rendering engine calibrated to match authentic Charter / Slate-Navy Overleaf layouts with publication-grade fidelity.
- **Calibrated Geometry:** `36pt` (`0.5 in`) margins, `22pt` centered name header, `RGB(25,45,70)` Slate-Navy section headings & `0.9pt` divider rules, `10pt` body/bullets/headings, `13pt` bullet indent, `11.8pt` line leading, and `5pt` Education gap.
- **Dual-Column Subheadings & Hanging-Indent Bullets:** Aligns role/company on the left and date/location on the right with collision-preventing wrapping, plus clickable `\href` hyperlinks (`textWithLink`).
- **Single-Page Vertical Budgeting:** Tight proportional metrics calibrated so a multi-role, multi-project resume fits onto exactly 1 page.
- **One-Click Overleaf Handoff (`openLatexInOverleaf`):** Submits the generated `.tex` source via a hidden POST form (`encoded_snip` + `snip_name[]`) directly to `https://www.overleaf.com/docs`, explicitly allowed in `vercel.json`'s CSP `form-action 'self' https://www.overleaf.com`.

### 5.14 Interview Prep & Factual STAR Alignment Engine (`services/interviewPrepService.ts`)
- Synthesizes tailored behavioral and technical interview prep questions directly from verified resume accomplishments and target role requirements.
- Structures every response in high-impact STAR format (Situation, Task, Action, Result) with zero invented employer claims, paired with a collapsible card and one-click "Copy All Q&A" action.

### 5.15 Style & Factuality Audit + Prompt-Level Rhythm Guards (`services/factualityVerifier.ts`, `api/openrouter.ts`, `server/prompts.ts`)
- **Prompt-Level Prevention:** Both `api/openrouter.ts` and `server/prompts.ts` enforce `Sentence Rhythm & Clarity` rules targeting 15–28 words per sentence (avoiding >35 words; at most 1–2 if unavoidable) and avoiding common cover-letter clichés in favor of plain, concrete verbs, alongside a standardized 3-line contact header (`Name` / `Email • Phone • City` / `LinkedIn • Portfolio • GitHub`, zero dangling `•`).
- **Style & AI Cliché Check (`auditLetterStyle`):** Splits on terminal punctuation and blank-line breaks (so header/greeting lines do not skew sentence lengths), reports flagged clichés, lists exact long-sentence previews (`>36` words) with word counts, and pairs with a one-click **Fix in Edit** button focusing `#cover-letter-inline-editor`.
- **Number & Fact Check (`verifyCoverLetterFactuality`):** Uses unit- and boundary-aware regex matching so percentages (`98%`, `98 percent`) cannot falsely match bare digits in phone numbers/addresses, and verifies currencies (`$`, `₹`, `INR`, `£`, `€` with `lakh`/`crore`/`k`/`m`/`b`), multipliers (`Nx`), `R²`/`R^2` decimal scores, comma-separated counts (`13,320`, deduplicated against currency/duration matches), counted durations/entities (`N(+)? years/months/users/clients/engineers/associates/teams/projects/pipelines/tests`), and years.

---

## 6. Model Pipeline & Multi-Provider Routing Matrix

| Generation Mode | Groq LPU Primary (`GROQ_API_KEY`) | OpenRouter `:free` Fallback (`OPENROUTER_API_KEY`) | Architecture Role |
|---|---|---|---|
| **Balanced Engine (Standard)** | `openai/gpt-oss-120b` (`reasoning_effort: low`) | `nvidia/nemotron-3.5-lightning:free` | High-speed balanced prose and factual precision for general & senior roles |
| **Deep Reasoning Mode (Thinking)** | `openai/gpt-oss-120b` (`reasoning_effort: medium`) | `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` | Fast MoE reasoning for senior, principal, and cross-functional leadership roles |
| **Quick Draft (Low Latency)** | `qwen/qwen3.8-27b` | `nvidia/nemotron-3.5-lightning:free` | Instant rapid-iteration drafting |
| **URL Reader Engine (Search Grounding)** | `openai/gpt-oss-120b` (`reasoning_effort: low`) | `nvidia/nemotron-3.5-lightning:free` | Digesting full scraped job posting web pages |
| **Resume Formatting, AI Tailor & Outreach** | `qwen/qwen3.8-27b` | `nvidia/nemotron-3.5-lightning:free` | Organizes messy raw resume text, synthesizes ATS keyword bullets, and drafts LinkedIn DM / Cold Email / Why Us? / Thank-You (`<think>` stripped, scratchpad rejected) |

> **Target Length Control (`length`):** Optional `concise` (~180–220 words), `standard` (~280–360 words), or `detailed` (~420–500 words) selector enforced in the server-side prompt with zero extra API calls.

### 6.1 Multi-Tier Resilient Fallback Chain & SSE Streaming
- When `GROQ_API_KEY` is configured on the server, `/api/openrouter` routes to Groq LPU first (`openai/gpt-oss-120b` / `qwen/qwen3.8-27b`) for ~1–4s responses.
- If Groq is unconfigured, times out at 18s (`AbortController`), or hits upstream rate limits (HTTP 429/5xx), the handler seamlessly fails over across the OpenRouter `:free` chain: `nvidia/nemotron-3.5-lightning:free` ➔ `nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free` ➔ `openrouter/free` ➔ `google/gemma-4-26b-a4b-it:free` ➔ `google/gemma-4-31b-it:free`.
- Supports both Server-Sent Events (`stream: true` emitting `meta`, `delta`, and `done` frames) and standard JSON responses.

---

## 7. Project File & Directory Map

```
cover_letter_gen/
├── .github/workflows/
│   ├── ci.yml                     # CI workflow (Actions v5 / Node 22: typecheck, test, check:api, build, Rust WASM)
│   └── model-health.yml           # Daily scheduled Groq & OpenRouter free-tier health probe
├── api/                           # Vercel Serverless Functions (100% Self-Contained, zero relative imports)
│   ├── fetch-url.ts               # SSRF-safe URL scraper (inlined auth, Upstash/KV rate limit & SSRF)
│   └── openrouter.ts              # Groq + OpenRouter SSE proxy (inlined auth, Upstash/KV rate limit, prompts, scratchpad guards)
├── components/                    # React UI Components
│   ├── AnalyticsPanel.tsx         # Weekly SVG goal ring, KPIs, pipeline bar, missing skills & tone response bars
│   ├── AtsScoreCard.tsx           # Real-time ATS match, Before→After delta badge & Alignment Injector
│   ├── ByokModal.tsx              # Optional Bring Your Own Key modal (sessionStorage default)
│   ├── DraftsSection.tsx          # Local drafts library (search, sort, outreach badges, JSON backup/restore)
│   ├── GoogleButton.tsx           # FedCM / One Tap hardened Google Sign-In button
│   ├── Header.tsx                 # Floating Liquid Glass pill navbar, Workspace menu (Vault/BYOK/Shortcuts) & theme toggle
│   ├── icons.tsx                  # Minimalist inline SVG icon set
│   ├── InputSection.tsx           # Resume/JD/URL Fetch Preview, JD auto-detect, Clear, Tone/Length, Overleaf PDF/.tex export
│   ├── ModeSelector.tsx           # Capability-focused synthesis mode selector
│   ├── OutputSection.tsx          # Grouped Action Deck, Focus Reader + AI Rewrite, Highlights, Cliché/Factuality audit, Letterhead, Outreach cards, TXT/MD/PDF/DOCX/ZIP
│   ├── ResumeVaultModal.tsx       # Multi-persona IndexedDB resume vault with offline semantic ranking
│   ├── StepProgressRail.tsx       # Full-width balanced Liquid Glass 4-step editorial progress stepper
│   ├── TrackerSection.tsx         # IndexedDB CRM with List/Kanban board, sliding toggle, drag-and-drop, inline Edit & urgency badges
│   ├── UI.tsx                     # Reusable UI primitives (useSlidingIndicator, sliding Segmented, Field, Button, IconButton)
│   └── UpdateNotification.tsx     # Liquid Glass update toast with /version.json polling & refresh CTA
├── crates/                        # Native Rust Crates (WebAssembly & Systems Engines)
│   ├── ats_engine/                # Rust AST tokenizer, keyword gap & metric density WASM engine
│   ├── fetch_url/                 # High-performance SSRF-hardened Tokio/Rustls scraper engine
│   └── pdf_engine/                # Typographic editorial PDF 1.4 WASM rendering engine
├── docs/                          # Architecture, Schema & QA Documentation (indexed in root README.md)
│   ├── assets/                    # Light & dark mode README preview screenshots
│   ├── bugs-and-fixes/            # Bug logging protocol & starter template
│   ├── microservices/             # Optional FastAPI embeddings & Rust/Tectonic blueprints
│   ├── sandbox-browser/           # Headless Playwright reference kit
│   └── supabase-schema.sql        # Optional Postgres + pgvector schema & RLS policies
├── public/
│   ├── favicon.svg                # Vector dual-tone CC monogram browser tab favicon
│   ├── manifest.webmanifest       # Installable PWA web app manifest
│   ├── og-image.jpg               # 1200x630 (~100 KB) social preview banner (WhatsApp/X/LinkedIn/IG)
│   ├── sw.js                      # Offline app-shell service worker (versioned cache key)
│   └── version.json               # Deployed app version metadata for client polling
├── scripts/
│   ├── bundle-api.mjs             # Verifies api/*.ts remain 100% self-contained
│   ├── check-models.mjs           # Probes configured Groq & OpenRouter free-tier models
│   └── inspect-ui.cjs             # Playwright automated E2E & 0-overflow inspection
├── server/                        # Modular Server & Offline Unit-Test Utilities
│   ├── auth.ts                    # Dual-mode Google token verification (JWKS & tokeninfo)
│   ├── logger.ts                  # Structured JSON telemetry logger (optional Axiom ingest)
│   ├── prompts.ts                 # Server-owned prompts, XML isolation, model allowlists
│   ├── rateLimiter.ts             # Sliding-window rate limiting (Upstash/KV + in-memory)
│   ├── schemas.ts                 # Shared Zod validation schemas
│   └── urlSecurity.ts             # SSRF prevention, DNS check, IP blacklist, HTML stripper
├── services/                      # Client Services & Pure Offline Helpers
│   ├── appDb.ts                   # IndexedDB storage for Application Tracker & Resume Vault
│   ├── atsEngine.ts               # Dual-mode ATS v2 analyzer (Rust WASM + TS phrases/synonyms/semantic)
│   ├── auth.tsx                   # AuthContext, GoogleOAuthProvider, One Tap / FedCM lifecycle
│   ├── byok.ts                    # Optional BYOK key storage (sessionStorage default) & headers
│   ├── cloudSync.ts               # Optional Supabase cloud backup adapter (JWT Bearer support)
│   ├── diffService.ts             # Word-level diff tokenizer for Compare view
│   ├── draftStorage.ts            # Local-first atomic draft persistence (v2 + outreach snippets + quota recovery)
│   ├── factualityVerifier.ts      # Automated numeric/claim cross-check + offline AI cliché & style audit
│   ├── geminiService.ts           # Authenticated SSE/JSON client calling /api/* endpoints
│   ├── interviewPrepService.ts    # Factual STAR behavioral & technical interview Q&A generator
│   ├── jdExtractor.ts             # Offline heuristic detecting Company Name & Role Title from JD text
│   ├── latexAst.ts                # Structured LaTeX AST parser & renderer
│   ├── letterhead.ts              # Local-only saved contact letterhead helper for PDF/DOCX/TXT/MD exports
│   ├── liquidGlass.ts             # Chromium-only Canvas SDF rounded-pill bevel displacement map hook
│   ├── packetExportService.ts     # JSZip Application Packet bundler (cover letter + resume + prep)
│   ├── pdfExportService.ts        # Editorial PDF export (Rust WASM + jsPDF fallback + letterhead)
│   ├── resumeCleaner.ts           # Two-pass structuring utility (`cleanCrampedResumeText`)
│   ├── resumeExportService.ts     # Overleaf in-browser LaTeX AST vector PDF compiler & `.tex` export
│   └── semanticMatcher.ts         # Offline TF-IDF/cosine semantic matcher for ATS & Vault ranking
├── test/                          # Automated Bun Test Suite (75 tests across 10 suites)
│   ├── atsEngine.test.ts          # ATS keywords, scoring, and metrics detection tests
│   ├── auth.test.ts               # JWKS signature, expiry, audience, access token tests
│   ├── draftStorage.test.ts       # Storage v2 schema, atomic multi-save, migration, quota recovery tests
│   ├── fileValidation.test.ts     # PDF/DOCX file limits and scanned detection tests
│   ├── openrouter.test.ts         # Model routing, customInstructions, prompt injection, XML tags tests
│   ├── pdfExportService.test.ts   # Editorial PDF generation & pagination tests
│   ├── resumeCleaner.test.ts      # Line-start/inline section breaks, bullets, contact info tests
│   ├── urlSecurity.test.ts        # SSRF IP blacklists, DNS resolution, redirect tests
│   ├── v2510Features.test.ts      # ATS v2, semantic matcher, verifier, diff, LaTeX AST, Zod, BYOK tests
│   └── v268Features.test.ts       # `<think>` stripping, scratchpad rejection, Draft.outreach, letterhead tests
├── .env.example                   # Environment variable template (Groq, OpenRouter, OAuth, Upstash/KV, Supabase, Axiom)
├── .gitattributes                 # Pins LF line endings across Windows dev & Ubuntu CI
├── .gitignore                     # Ignores node_modules, dist, .vercel, artifacts/, target/, .env*
├── App.tsx                        # Root studio, workspace auto-save, SSE stream, Split-Pane & Archive Dock
├── bun.lock                       # Bun lockfile
├── favicon.svg                    # Root mirror of public/favicon.svg
├── index.css                      # Tailwind v4 theme, iOS 26/27 Liquid Glass tokens, paper grain & shimmer
├── index.html                     # HTML entry, Google Fonts, OpenGraph/Twitter meta tags
├── index.tsx                      # React 19 mount entry
├── package.json                   # Project manifest, scripts, and dependencies
├── package-lock.json              # npm/Vercel compatibility lockfile
├── tsconfig.json                  # Strict TypeScript configuration
├── types.ts                       # Shared frontend TypeScript definitions
├── vercel.json                    # Vercel function maxDuration, CSP, and HTTP security headers
├── vite-env.d.ts                  # Vite client type declarations
├── vite.config.ts                 # Vite config with dev-server API proxy & split vendor chunks
├── AGENTS.md                      # Repository workflow & invariants
├── UI-DESIGN-LANGUAGE.md          # Injectable Liquid Glass & editorial design system reference
├── COMMIT-HISTORY.md              # Exhaustive chronological commit history & version log
├── LICENSE                        # Copyright license
├── PROJECT-INFO.md                # THIS FILE (Comprehensive source of truth)
└── README.md                      # Public GitHub documentation
```

---

## 8. Rust Systems & WebAssembly Engineering Suite (Deep Dive)

CoverCraft implements a multi-crate Rust workspace under `crates/` to deliver native systems performance, verifiable memory safety, and client-side privacy without external service overhead:

### 8.1 Engine 1 — WebAssembly ATS Intelligence Engine (`crates/ats_engine`)
- **Role:** High-speed client-side resume-to-job matching, keyword alignment, and metric density detection.
- **Tech Stack:** Rust 2021, `wasm-bindgen`, `serde`, `serde_json`, compiled to `.wasm` targeting WebAssembly.
- **Mechanism:** Tokenizes resumes and job descriptions using custom regex-free character classification, extracts multi-word technical compounds, calculates normalized keyword match densities, and scores quantifiable achievement metrics (`%`, `$`, multiplier patterns).
- **Performance & Privacy:** Executes in <1 ms inside the browser; zero candidate data leaves the user's device.
- **Architecture:** Dual-mode service in `services/atsEngine.ts` dynamically loads the compiled WASM binary with automatic zero-latency fallback to an identical TypeScript tokenizer for test runners and non-WASM environments.

### 8.2 Engine 2 — Native High-Performance SSRF Scraper (`crates/fetch_url`)
- **Role:** Hardened, isolated network engine for fetching and sanitizing remote job postings.
- **Tech Stack:** Rust 2021, `tokio` asynchronous runtime, `reqwest` with `rustls-tls` (no OpenSSL dependency), `url`, `regex`.
- **Mechanism:** Enforces HTTPS/port 443, resolves hostnames against DNS, validates IP addresses against CIDR blocklists (loopback, RFC 1918 private, link-local, cloud metadata `169.254.169.254`), follows bounded manual redirects (max 3), and enforces streaming byte limits (2 MB).
- **Stripping & Output:** Cleans messy web HTML into bounded plain-text job postings (≤12,000 chars) for prompt ingestion.
- **Distribution:** Standalone CLI executable and embeddable Rust crate.

### 8.3 Engine 3 — WebAssembly Typographic Vector PDF Engine (`crates/pdf_engine`)
- **Role:** Standalone client-side vector PDF document generator and editorial typesetter.
- **Tech Stack:** Rust 2021, `wasm-bindgen`, `serde`, custom PDF 1.4 low-level serializer.
- **Mechanism:** Builds pure vector PDF 1.4 objects directly in memory without heavy headless browsers or external C libraries. Calculates exact font metrics, handles optical letterpress margins (0.75 in / 54 pt), manages paragraph line wrapping, and handles dynamic multi-page pagination.
- **Performance:** Generates publication-ready PDFs in <10 ms in-browser, delivering crisp, searchable vector typography.
- **Architecture:** Seamlessly integrated via `services/pdfExportService.ts` with matching jsPDF fallback layout.

---

## 9. CLI & Developer Reference (Bun First & Cargo)

All development, testing, and compilation tasks run through **Bun** and **Cargo**:

```bash
# 1. Install frontend & test dependencies
bun install

# 2. Start local development server with API parity middleware (:3000)
bun run dev

# 3. Execute strict TypeScript typecheck (0 errors required)
bun run typecheck

# 4. Run automated test suite (75 tests across 10 test suites)
bun test

# 5. Verify self-contained api/*.ts serverless bundles
bun run check:api

# 6. Probe configured Groq & OpenRouter free-tier models
bun run check:models

# 7. Compile production Vite application bundle
bun run build

# 8. Run headless Playwright UI & 0-overflow inspection
node scripts/inspect-ui.cjs

# 9. Build Rust Crates (Native Scraper & WASM Engines)
bun run build:wasm
cd crates/fetch_url && cargo build --release
cd crates/pdf_engine && wasm-pack build --target web --release
```

*(npm commands like `npm run dev`, `npm test`, and `npm run build` remain fully compatible).*

---

## 10. Ready-Made Portfolio & Resume Bullets (Strictly Verified Facts)

> **Reference Usage:** Strictly verified technical facts summarizing the repository's architecture, security model, and capabilities.

### Resume Bullets (Technical & Quantified)
- **Engineered a full-stack AI document generation studio** (React 19, Bun 1.4, Vite 6, Tailwind v4, TypeScript) deployed on Vercel with dual-gateway Groq LPU (`openai/gpt-oss-120b`, `qwen/qwen3.8-27b`) and OpenRouter `:free` failover routing, live Server-Sent Events (SSE) token streaming, and an optional user-supplied BYOK key mode.
- **Architected a client-side WebAssembly (WASM) ATS v2 & semantic matching suite in Rust + TypeScript** (`crates/ats_engine`, `services/atsEngine.ts`, `services/semanticMatcher.ts`), combining multi-word phrase extraction, synonym normalization, section weighting, Before→After injection delta tracking, and metric density analysis in <1 ms with 100% in-browser privacy.
- **Built an in-browser Overleaf LaTeX AST vector PDF compiler & editorial PDF WASM engine** (`services/resumeExportService.ts`, `services/latexAst.ts`, `crates/pdf_engine`), compiling `.tex` resumes in <30 ms calibrated to a Charter / Slate-Navy layout (`0.5in` / `36pt` margins, `22pt` centered name, `RGB(25,45,70)` rules, `10pt` body/bullets, `13pt` indent, `11.8pt` leading, clickable `\href` annotations, 1-page fit), plus one-click **Open in Overleaf ↗** POST handoff.
- **Engineered a high-performance native Rust SSRF scraper engine** (`crates/fetch_url`) utilizing `tokio` and pure-Rust `rustls` to safely fetch remote job postings with DNS verification, RFC 1918 / cloud-metadata IP blocking, bounded 3-hop redirects, and 2 MB streaming byte caps (mirrored in `api/fetch-url.ts`).
- **Hardened a production server security perimeter** (`api/openrouter.ts`, `api/fetch-url.ts`, `vercel.json`) with RSA-SHA256 Google JWKS verification + strict-audience OAuth `tokeninfo` fallback, Upstash Redis / Vercel Marketplace KV durable REST pipeline rate limiting (2.5s timeout + in-memory fallback), and a tailored `Content-Security-Policy` header (`'wasm-unsafe-eval'`, Google FedCM/One Tap, `form-action 'self' https://www.overleaf.com`, `frame-ancestors 'none'`, `object-src 'none'`).
- **Eliminated LLM reasoning scratchpad leaks, clichés & prompt-injection risk** by isolating untrusted inputs inside XML fences, enforcing explicit `reasoning_effort` budgets, stripping `<think>` tags, rejecting scratchpad dumps with automatic failover, instructing 15–28 word sentence rhythm & 3-line contact headers, and running offline **Style & AI Cliché Check** (long-sentence previews + `Fix in Edit`) + unit/boundary-safe **Number & Fact Check** (`services/factualityVerifier.ts`).
- **Designed a local-first career CRM & iOS 26/27 Liquid Glass studio UI** featuring frosted specular-rim blur surfaces, Focus Reader mode with inline AI Rewrite, single-row Step Progress Rail, Unified Archive Dock, IndexedDB multi-persona Resume Vault, Application Tracker with List/Kanban drag-and-drop & inline editing, SVG Weekly Goal analytics ring, `Draft.outreach` snippet persistence, and an installable offline PWA shell (`sw.js`, `manifest.webmanifest`).
- **Maintained CI/CD reliability & 100% self-contained serverless parity** (`scripts/bundle-api.mjs`, `scripts/check-models.mjs`, `.gitattributes` LF pin, GitHub Actions v5 / Node 22 LTS) with automated Rust WASM builds, daily free-tier AI model health probes, and **75 passing unit tests across 10 Bun test suites**.

### 10.1 Portfolio Card Blocks (abufolio)

**Standard Block:**
```text
Title: CoverCraft — Grounded AI Document & Career Studio
Subtitle: Full-Stack Web Application (React 19, Rust WASM, Bun 1.4, Vite 6, Tailwind v4, Groq / OpenRouter, Upstash Redis, Vercel)
Description: An editorial iOS Liquid Glass AI cover-letter & outreach studio that streams tailored letters in real time from PDF/DOCX/LaTeX resumes and job postings. Features client-side Rust WebAssembly ATS v2 matching, an in-browser <30ms Overleaf LaTeX-to-PDF compiler, Groq + OpenRouter SSE streaming with reasoning-leak failover, server-verified Google auth, Upstash Redis durable rate limiting, CSP & SSRF defenses, and a local-first IndexedDB CRM with Kanban board and offline drafts.
Tags: React 19 · Rust (WASM) · Bun · TypeScript · Tailwind v4 · Groq · OpenRouter · Upstash Redis · Vercel
Links: Live Demo (https://coverltr.vercel.app/) · GitHub (https://github.com/abustark/cover_letter_gen)
```

**Short Variant (~30 words for compact views):**
> Privacy-first document-to-letter pipeline: Rust WebAssembly ATS v2 & vector PDF layout, Upstash Redis rate limiting, SSRF & CSP hardening, Groq/OpenRouter SSE streaming, and a local-first IndexedDB CRM.

### 10.2 Feature → Mechanism Translation (Framing Reference)

| Product Feature | Say This Instead (Engineering Mechanism) |
|---|---|
| Cover letter generator | document-to-letter pipeline with server-enforced XML prompt isolation & `length` control (`concise`/`standard`/`detailed`) |
| Upload resume | client-side PDF/DOCX/`.tex` binary & AST extraction (`pdfjs-dist`, `mammoth`, `latexAst.ts`), lazy-loaded in-memory |
| ATS intelligence & delta | client-side Rust WASM + TS v2 analyzer (synonyms, phrases, section weights, semantic score, Before→After delta) |
| Keyword Auto-Injection | real-time AST mutation loop injecting missing requirements into experience bullets with live re-tokenization |
| PDF typesetting | client-side Rust WASM vector PDF layout engine (`crates/pdf_engine`) with jsPDF fallback & optional saved letterhead |
| Overleaf ATS PDF & Handoff | calibrated single-page vector typesetter (`36pt`/`0.5in` margins, `22pt` name, `RGB(25,45,70)` rules, `10pt` body) + **Open in Overleaf ↗** POST (`form-action`) |
| Factuality & Style Check | unit/boundary-safe **Number & Fact Check** (`%`, `$`/`₹`/`INR`/`£`/`€`, `R²`, counts, durations, years) + long-sentence previews & one-click `Fix in Edit` |
| Outreach suite | structured `linkedin-dm`, `cold-email`, `short-answer`, & `thank-you` cards with `<think>` stripping, scratchpad failover & `mailto:` |
| Interview Q&A | factual STAR behavioral and technical interview questions grounded exclusively in candidate achievements |
| Paste job URL & Preview | server-side fetch with SSRF defense (mirrored in native Rust `crates/fetch_url`), capped at 12k chars, powering ATS & Vault |
| 4 modes / 4 tones / 3 lengths | routing matrix — 48 prompt configurations across Groq LPU primary & OpenRouter `:free` failover pool |
| API keys & CSP are safe | key & header boundary — server-only keys in Vercel env, 0 secrets bundled, tailored `Content-Security-Policy` |
| Durable rate limiting | Upstash Redis / Vercel KV REST pipeline (`INCR`, `EXPIRE NX`, `TTL`) in both `api/*.ts` with 2.5s timeout & memory fallback |
| Local drafts & Tracker CRM | local-first persistence — `localStorage` drafts (with `outreach` snippets & backup JSON) + `IndexedDB` Kanban CRM & Vault |
| BYOK Mode | optional user-supplied Groq/OpenRouter key stored in `sessionStorage` by default (`localStorage` strictly opt-in) |
| Google sign-in | server-verified OAuth boundary (RS256 JWKS signature + strict-audience tokeninfo fallback, FedCM / One Tap) |
| iOS 26/27 Liquid Glass UI | translucent frosted blur (`backdrop-filter: blur(26px) saturate(190%)`) with specular inner rim highlights & One-Glass-Layer hierarchy |
| Installable PWA | offline app-shell service worker (`public/sw.js`) + `manifest.webmanifest` + `/version.json` update toast |

---

## 11. Launch Hooks & Social Posting Blueprints

### 11.1 Ready-to-Publish LinkedIn Post Template
```text
Most LLM wrappers leak API keys or suffer from SSRF vulnerabilities and hallucinated credentials.

I built CoverCraft to show what a privacy-first, defensible AI document pipeline looks like.

Instead of another toy wrapper, CoverCraft is an editorial document studio designed with real security boundaries and native systems engineering:

🦀 Rust & WebAssembly Systems: Client-side ATS resume tokenizer (crates/ats_engine), live keyword auto-injection loop, and typographic vector PDF layout engine (crates/pdf_engine) compiled to WASM for sub-millisecond execution with zero data egress.
📄 Overleaf & LaTeX Precision: Native .tex resume ingestion with preamble sanitization and direct Overleaf-calibrated single-page vector ATS PDF generation.
🛡️ Hardened SSRF Defense: When pasting job links, our scraper verifies DNS and enforces strict IP blacklists—blocking private networks, link-local addresses, and cloud metadata endpoints (169.254.169.254), mirrored in a native Tokio/Rustls systems engine (crates/fetch_url).
🔒 Zero-Upload Privacy: Candidate resumes (PDF/DOCX) are parsed entirely in-browser using pdfjs-dist and mammoth. Original documents never touch any server or cloud database.
🎯 Anti-Hallucination Prompts: Server-owned XML prompt boundaries enforce strict single-source-of-truth grounding against the candidate's actual credentials, backed by an interactive post-generation factuality audit.
⚡ Modern Toolchain: Powered by React 19, Rust WASM, Bun 1.4, Vite 6, and Tailwind v4, backed by 75 automated unit tests in Bun and GitHub Actions CI.
🎨 Editorial Aesthetics: High-prestige Playfair Display typography, custom CC monogram, and a tactile stationery interface—zero neon AI slop.

Live site: https://coverltr.vercel.app/
Source: https://github.com/abustark/cover_letter_gen

I’d love to hear your thoughts on the architecture and security approach!

#Rust #WebAssembly #React #TypeScript #Bun #SoftwareEngineering #AppliedAI #FullStack #SystemDesign
```

### 11.2 Twitter / X Video Demo Shot List & Tweet Template
**Video Demo Shot List (30s):**
1. **Intake (0:00–0:08):** Drag and drop sample PDF resume into `Input 01`; layout-aware Y-coordinate tracking preserves section headers.
2. **Configuration (0:08–0:14):** Flip the sliding theme switch to preview the diagonal curtain transition; glide across `Tone` (`Confident` / `Creative`) and `Target Length`.
3. **Generation & Audit (0:14–0:22):** Click generate; show streaming synthesis, editorial stationery paper sheet, and interactive 5-point factuality review checklist.
4. **Export (0:22–0:30):** 1-click export downloading the publication-grade Rust WASM vector PDF.

**Tweet Copy:**
```text
No neon AI slop — just high-end editorial typesetting and defensible systems engineering under the hood.

Built CoverCraft: a privacy-first AI cover letter studio featuring Rust WebAssembly ATS analysis & vector PDF layout, SSRF defense, client-side document parsing, and 75 automated tests in Bun.

Try it: https://coverltr.vercel.app/
Code: https://github.com/abustark/cover_letter_gen
```

---

## 12. Messaging Guidelines & Role-Fit Matrix

### 12.1 Language & Terminology Rules
- **Use:** pipeline, extraction, routing, boundary, constraint, proxy, server-side, client-side, pinned, validated, stripped, cryptographic JWKS, SSRF defense, WebAssembly, Rust systems engine.
- **Ban:** AI-powered (as lead), seamless, cutting-edge, leverage, effortless, revolutionary, magic.
- **Never Claim:** Active production user counts, conversion metrics, or active cloud database hosting (Supabase `docs/supabase-schema.sql` is an optional opt-in blueprint; runtime defaults to local-first `localStorage` / `IndexedDB` + Upstash/KV Redis rate limiting). Also note that while PDF/DOCX/`.tex` files are parsed client-side, extracted text is transmitted to `/api/openrouter` when generating.

### 12.2 Role-Fit Map (Honest Breakdown)
| Target Role | Strength of this Project | Positioning Strategy |
|---|---|---|
| **Applied AI Developer** | **Strong** — dual-gateway model routing, SSE streaming, XML prompt contracts, scratchpad failover, key isolation | Lead card position; primary showcase fit |
| **Data & Systems Engineer** | **Strong** — extraction pipeline, Rust systems scraper, WASM modules, Upstash Redis rate limiting, CSP | Focus on SSRF defense, data boundaries, durable rate limits, and WASM performance |
| **Frontend / Design Engineer** | **Strong** — iOS 26/27 Liquid Glass UI, Focus Reader, Kanban CRM, SVG analytics, responsive PWA | Lead with Liquid Glass craft, zero-overflow layouts, and client-side privacy |
| **Data Analyst** | **Medium** | Pair with document parsing, ATS v2 scoring, and heuristic cleaning |
| **Database / SQL Developer** | **Light** (optional schema blueprint only) | Mention `IndexedDB` + Redis rate limiting and optional Postgres/pgvector RLS DDL honestly — do not claim active SQL analytics backend |
