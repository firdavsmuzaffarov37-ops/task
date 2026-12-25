-- TaskFlow Supabase Schema (Auth + RLS)
-- Run this in Supabase Dashboard -> SQL Editor if not already applied via MCP.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null default '',
  email text not null default '',
  university text not null default '',
  major text not null default '',
  bio text not null default '',
  avatar text not null default '',
  created_at timestamptz not null default now(),
  last_sign_in_at timestamptz,
  login_count integer not null default 0,
  updated_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  description text not null default '',
  category text not null check (category in ('Education', 'Personal', 'Work', 'Projects', 'Other')),
  priority text not null check (priority in ('Low', 'Medium', 'High')),
  status text not null check (status in ('To Do', 'In Progress', 'Completed')),
  due_date date,
  position integer not null default 0,
  completed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_user_id_idx on public.tasks(user_id);
create index if not exists tasks_user_status_idx on public.tasks(user_id, status);

alter table public.profiles enable row level security;
alter table public.tasks enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
set search_path = public
as $$
  select coalesce(((select auth.jwt()) -> 'app_metadata' ->> 'role') = 'admin', false);
$$;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles for select
  using ((select auth.uid()) = id or public.is_admin());

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles for insert
  with check ((select auth.uid()) = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles for update
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop policy if exists "Users can view own tasks" on public.tasks;
create policy "Users can view own tasks"
  on public.tasks for select
  using ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "Users can insert own tasks" on public.tasks;
create policy "Users can insert own tasks"
  on public.tasks for insert
  with check ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "Users can update own tasks" on public.tasks;
create policy "Users can update own tasks"
  on public.tasks for update
  using ((select auth.uid()) = user_id or public.is_admin())
  with check ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "Users can delete own tasks" on public.tasks;
create policy "Users can delete own tasks"
  on public.tasks for delete
  using ((select auth.uid()) = user_id or public.is_admin());

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, name, email)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.email, '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Auto-confirm email on signup so users can sign in without email confirmation
create or replace function public.auto_confirm_email()
returns trigger
language plpgsql
security definer
set search_path = auth, public
as $$
begin
  if new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end;
$$;

drop trigger if exists on_auth_user_auto_confirm on auth.users;
create trigger on_auth_user_auto_confirm
  before insert on auth.users
  for each row execute procedure public.auto_confirm_email();

-- Admin Activity Logs & Login Tracking
create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  user_name text not null default '',
  user_email text not null default '',
  action text not null check (action in ('sign_in', 'sign_up', 'task_added', 'task_completed', 'task_deleted')),
  task_title text not null default '',
  task_category text not null default '',
  task_priority text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists activity_logs_created_at_idx on public.activity_logs(created_at desc);
create index if not exists activity_logs_action_idx on public.activity_logs(action);
create index if not exists activity_logs_user_id_idx on public.activity_logs(user_id);

alter table public.activity_logs enable row level security;

drop policy if exists "Admins can view all activity logs" on public.activity_logs;
create policy "Admins can view all activity logs"
  on public.activity_logs for select
  using (public.is_admin());

drop policy if exists "Authenticated users can insert own activity logs" on public.activity_logs;
create policy "Authenticated users can insert own activity logs"
  on public.activity_logs for insert
  with check ((select auth.uid()) = user_id or public.is_admin());

drop policy if exists "Admins can delete activity logs" on public.activity_logs;
create policy "Admins can delete activity logs"
  on public.activity_logs for delete
  using (public.is_admin());

create or replace function public.record_auth_event(p_action text default 'sign_in')
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_name text := '';
  v_email text := '';
  v_act text := case when p_action = 'sign_up' then 'sign_up' else 'sign_in' end;
begin
  if v_uid is null then
    return;
  end if;

  select name, email into v_name, v_email
  from public.profiles
  where id = v_uid;

  v_email := coalesce(nullif(v_email, ''), auth.jwt() ->> 'email', '');
  v_name := coalesce(nullif(v_name, ''), split_part(v_email, '@', 1), 'User');

  update public.profiles
  set last_sign_in_at = now(),
      login_count = coalesce(login_count, 0) + 1
  where id = v_uid;

  insert into public.activity_logs (user_id, user_name, user_email, action, created_at)
  values (v_uid, v_name, v_email, v_act, now());
end;
$$;

grant execute on function public.record_auth_event(text) to authenticated;

create or replace function public.log_task_activity()
returns trigger
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  v_uid uuid;
  v_name text := '';
  v_email text := '';
begin
  v_uid := case when tg_op = 'DELETE' then old.user_id else new.user_id end;

  if tg_op = 'DELETE' and (v_uid is null or not exists (select 1 from auth.users where id = v_uid)) then
    return old;
  end if;

  select name, email into v_name, v_email
  from public.profiles
  where id = v_uid;

  v_name := coalesce(nullif(v_name, ''), split_part(coalesce(v_email, ''), '@', 1), 'User');
  v_email := coalesce(v_email, '');

  if tg_op = 'INSERT' then
    insert into public.activity_logs (user_id, user_name, user_email, action, task_title, task_category, task_priority, created_at)
    values (v_uid, v_name, v_email, 'task_added', coalesce(new.title, ''), coalesce(new.category, ''), coalesce(new.priority, ''), coalesce(new.created_at, now()));
    return new;
  elsif tg_op = 'UPDATE' then
    if old.status is distinct from 'Completed' and new.status = 'Completed' then
      insert into public.activity_logs (user_id, user_name, user_email, action, task_title, task_category, task_priority, created_at)
      values (v_uid, v_name, v_email, 'task_completed', coalesce(new.title, ''), coalesce(new.category, ''), coalesce(new.priority, ''), now());
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    insert into public.activity_logs (user_id, user_name, user_email, action, task_title, task_category, task_priority, created_at)
    values (v_uid, v_name, v_email, 'task_deleted', coalesce(old.title, ''), coalesce(old.category, ''), coalesce(old.priority, ''), now());
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists on_task_activity_log on public.tasks;
create trigger on_task_activity_log
  after insert or update or delete on public.tasks
  for each row execute procedure public.log_task_activity();

revoke all on function public.auto_confirm_email() from public, anon, authenticated;
revoke all on function public.handle_new_user() from public, anon, authenticated;
revoke all on function public.log_task_activity() from public, anon, authenticated;
revoke all on function public.record_auth_event(text) from public, anon;
grant execute on function public.record_auth_event(text) to authenticated;
