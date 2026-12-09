-- Jalankan sekali di Supabase → SQL Editor.
create table public.skd_data (
  user_id uuid primary key default auth.uid() references auth.users on delete cascade,
  riwayat jsonb not null default '[]',
  diubah timestamptz not null default now()
);
alter table public.skd_data enable row level security;
create policy "milik sendiri" on public.skd_data
  for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
