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
