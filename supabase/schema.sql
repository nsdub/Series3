-- Series 3 study app — sync storage.
--
-- One row per sync code. The whole progress document lives in `state`; the
-- client and the server both merge per question, so a row is never a source of
-- truth that can overwrite another device's work.
--
-- Run this once in the Supabase SQL editor.

create table if not exists public.progress (
  sync_code  text primary key,
  state      jsonb       not null,
  updated_at timestamptz not null default now()
);

-- Row-level security is enabled with NO policies, which denies all access to
-- the anon and authenticated roles. Only the service-role key can read or
-- write, and that key is held by the serverless function and never shipped to
-- a browser. Without this, the anon key in any client could read every row.
alter table public.progress enable row level security;

-- Housekeeping: a code that has not been touched in a year is dead weight.
create index if not exists progress_updated_at_idx on public.progress (updated_at);
