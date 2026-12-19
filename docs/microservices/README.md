# Optional Microservices Blueprint (Fly.io / Railway)

CoverCraft runs 100% serverless on Vercel out of the box. If you later want to add heavy native compilation or neural embedding endpoints as portfolio projects, here are the two drop-in blueprints:

## 1. Python FastAPI + `uv` (Semantic NLP Embeddings)
- Stack: `FastAPI`, `sentence-transformers` (`BAAI/bge-small-en-v1.5`), `spacy`
- Endpoints:
  - `POST /embed` — returns 384-dim vectors for resume & JD bullets (pairs directly with `covercraft_resume_embeddings` in `docs/supabase-schema.sql`).
  - `POST /entities` — extracts structured skills, dates, titles, and organizations for deeper hallucination verification.

## 2. Rust `axum` + `tectonic` (Real LaTeX → PDF Compiler)
- Stack: `axum`, `tokio`, `tectonic`
- Endpoint:
  - `POST /compile-latex` — compiles sanitized `.tex` source into a real TeX-typeset PDF byte stream inside a resource-capped, network-disabled sandbox.
- Note: CoverCraft's built-in client-side compiler (`services/resumeExportService.ts`) already produces fast Slate-Navy Charter PDFs with zero server cost.
