# CoverCraft Documentation & QA Assets

This directory holds architecture specs, database schemas, visual previews, and developer workflow kits:

| Path | Purpose |
|---|---|
| [`assets/`](assets/) | Light and dark mode showcase screenshots referenced in the root `README.md`. |
| [`supabase-schema.sql`](supabase-schema.sql) | Optional Postgres + `pgvector` schema & RLS policies for opt-in cloud sync (`services/cloudSync.ts`). |
| [`microservices/README.md`](microservices/README.md) | Optional drop-in blueprints for external FastAPI embedding & Rust/Tectonic LaTeX microservices. |
| [`bugs-and-fixes/`](bugs-and-fixes/) | Reusable bug-fix registry protocol and starter template kit. |
| [`sandbox-browser/`](sandbox-browser/) | Reference kit for running headless Playwright browser checks in restricted environments (active project script lives at [`scripts/inspect-ui.cjs`](../scripts/inspect-ui.cjs)). |

## Top-Level Project Docs

- [`../README.md`](../README.md) — Public overview, features, model routing, scripts, and security model.
- [`../PROJECT-INFO.md`](../PROJECT-INFO.md) — Definitive technical source of truth, full repository tree, design tokens, and portfolio framing.
- [`../COMMIT-HISTORY.md`](../COMMIT-HISTORY.md) — Chronological versioned commit log (`2.0.0` → current) and `Next version` tracker.
- [`../HANDOFF.md`](../HANDOFF.md) — Concise status handoff for switching AI agents or developer environments.
- [`../AGENTS.md`](../AGENTS.md) — Mandatory agent execution rules, versioning schema, and repository invariants.
