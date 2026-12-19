-- Optional CoverCraft Cloud Sync Schema (Supabase / Postgres + pgvector + RLS)
-- Enable pgvector if you want server-side semantic resume/JD matching:
create extension if not exists vector;

create table if not exists public.covercraft_sync_snapshots (
  user_sub text primary key,
  applications_json jsonb not null default '[]'::jsonb,
  personas_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

-- Optional semantic embeddings store (e.g. bge-small-en-v1.5 384-dim vectors)
create table if not exists public.covercraft_resume_embeddings (
  id uuid primary key default gen_random_uuid(),
  user_sub text not null,
  persona_id text not null,
  content_hash text not null,
  embedding vector(384),
  created_at timestamptz not null default now()
);

create index if not exists idx_resume_embeddings_user on public.covercraft_resume_embeddings(user_sub);
create index if not exists idx_resume_embeddings_hnsw
  on public.covercraft_resume_embeddings using hnsw (embedding vector_cosine_ops);

alter table public.covercraft_sync_snapshots enable row level security;
alter table public.covercraft_resume_embeddings enable row level security;

-- Lock rows to the authenticated subject claim (replace with Supabase auth.uid()::text if using Supabase Auth)
create policy "owner_sync_rw"
  on public.covercraft_sync_snapshots
  for all
  using (user_sub = coalesce(current_setting('request.jwt.claims', true)::json->>'sub', ''))
  with check (user_sub = coalesce(current_setting('request.jwt.claims', true)::json->>'sub', ''));

create policy "owner_embeddings_rw"
  on public.covercraft_resume_embeddings
  for all
  using (user_sub = coalesce(current_setting('request.jwt.claims', true)::json->>'sub', ''))
  with check (user_sub = coalesce(current_setting('request.jwt.claims', true)::json->>'sub', ''));
