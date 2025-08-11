-- Phase 2: Authentication foundations — org invites + accept function

-- 1) Create org_invites table
create table if not exists public.org_invites (
  id uuid primary key default gen_random_uuid(),
  org_id uuid not null,
  email text not null,
  role auto_org_role not null default 'member',
  token text not null unique,
  expires_at timestamptz not null default (now() + interval '7 days'),
  invited_by uuid not null default auth.uid(),
  accepted_at timestamptz,
  status text not null default 'pending',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexes to speed up lookups
create index if not exists idx_org_invites_org on public.org_invites(org_id);
create index if not exists idx_org_invites_email on public.org_invites(lower(email));
create index if not exists idx_org_invites_status on public.org_invites(status);

-- 2) Enable RLS and secure policies
alter table public.org_invites enable row level security;

-- Members can view invites in their org
create policy if not exists "Members can view invites"
  on public.org_invites
  for select
  using (is_org_member(org_id));

-- Owners & managers manage invites (insert/update/delete)
create policy if not exists "Owners & managers manage invites"
  on public.org_invites
  for all
  using (has_org_role(org_id, 'owner'::auto_org_role) or has_org_role(org_id, 'manager'::auto_org_role))
  with check (has_org_role(org_id, 'owner'::auto_org_role) or has_org_role(org_id, 'manager'::auto_org_role));

-- 3) Updated_at trigger
create or replace function public.update_updated_at_column()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;$$ language plpgsql;

create trigger trg_update_org_invites_updated_at
before update on public.org_invites
for each row execute function public.update_updated_at_column();

-- 4) Accept invite function (SECURITY DEFINER) — consumes token, adds membership, marks accepted
create or replace function public.accept_org_invite(p_token text)
returns boolean
language plpgsql
security definer
set search_path = 'public', 'pg_temp'
as $$
declare
  v_invite record;
begin
  -- Lock the invite row to avoid double-accept race
  select * into v_invite
  from public.org_invites
  where token = p_token
    and status = 'pending'
    and expires_at > now()
  for update;

  if not found then
    return false; -- invalid or expired token
  end if;

  -- Add org membership for current user; ignore if already a member
  insert into public.auto_org_members(org_id, user_id, role, status, joined_at)
  values (v_invite.org_id, auth.uid(), v_invite.role, 'active', now())
  on conflict (org_id, user_id) do nothing;

  -- Mark invite as accepted
  update public.org_invites
  set accepted_at = now(), status = 'accepted', updated_at = now()
  where id = v_invite.id;

  return true;
end;$$;
