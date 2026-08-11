-- Run this in the Supabase SQL editor. If you already ran the old schema.sql,
-- this ALTER-based version is safe to run again -- it won't wipe your data.

create table if not exists tracker_data (
  id int primary key default 1,
  jobs jsonb not null default '{}'::jsonb,
  tracks jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  constraint single_row check (id = 1)
);

-- Migrate old columns into jobs if upgrading from the first version
do $$
begin
  if exists (select 1 from information_schema.columns where table_name='tracker_data' and column_name='tasks') then
    update tracker_data
    set jobs = jsonb_build_object('tasks', coalesce(tasks,'{}'::jsonb), 'apps', coalesce(apps,'[]'::jsonb), 'resDone', coalesce(res_done,'{}'::jsonb))
    where id = 1;
    alter table tracker_data drop column if exists tasks;
    alter table tracker_data drop column if exists apps;
    alter table tracker_data drop column if exists res_done;
  end if;
end $$;

insert into tracker_data (id) values (1)
on conflict (id) do nothing;

-- ============================================================
-- Multi-user tracks table (v2). Run this block too -- it's
-- additive and safe to re-run. `tracker_data` above stays in
-- place until the one-time migration (pages/api/admin/migrate.js)
-- has copied it into per-user `tracks` rows; you can drop it
-- afterwards if you want (see the commented DROP at the bottom).
-- ============================================================

create table if not exists tracks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  label text not null,
  emoji text not null default '📌',
  color text not null default '#3B5BA9',
  entry_type text not null, -- 'jobs' | 'checkins' | 'checklist' | 'counter'
  data jsonb not null default '{}'::jsonb,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table tracks enable row level security;

drop policy if exists "own tracks" on tracks;
create policy "own tracks" on tracks
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

-- Once you've confirmed the migration worked and no longer need the
-- old single-row table, you can run:
-- drop table if exists tracker_data;

-- ============================================================
-- Explicit service_role grants. This project's Supabase instance
-- doesn't seem to have the default service_role grants Supabase
-- normally sets up automatically -- without these, the server-side
-- API (which always uses the service-role key) gets a Postgres
-- "permission denied" error even though service_role is meant to
-- bypass RLS. Safe to re-run.
-- ============================================================

grant usage on schema public to service_role;
grant select, insert, update, delete on tracker_data to service_role;
grant select, insert, update, delete on tracks to service_role;
