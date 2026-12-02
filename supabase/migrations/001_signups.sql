-- Run this in the Supabase SQL editor, or with the Supabase CLI, before
-- setting DATA_DRIVER=supabase. The server uses the service role key, which
-- bypasses row-level security. The anon key can insert and cannot read.

create table if not exists public.signups (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  kind text not null check (kind in ('list', 'band')),
  name text not null,
  town text not null,
  contact text not null,
  roles text[] not null default '{}',
  crews text[] not null default '{}',
  instrument text not null default '',
  style text not null default '',
  music_link text not null default ''
);

alter table public.signups enable row level security;

drop policy if exists "public can insert signups" on public.signups;
create policy "public can insert signups"
  on public.signups
  for insert
  to anon
  with check (true);

-- There is no select, update, or delete policy for anon or authenticated
-- users. A leaked anon key cannot read the list. Admin reads go through
-- the Node server with SUPABASE_SERVICE_ROLE_KEY.
