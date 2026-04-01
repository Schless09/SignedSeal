-- SignedSeal database schema for Supabase (run in SQL Editor or via migration tooling)
-- Includes: profiles (`public.users`), documents, signers, audit_log, RLS, and signing RPCs.

create extension if not exists "uuid-ossp";

-- Profile row per auth user (name `public.users` per product spec; distinct from auth.users)
create table if not exists public.users (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  avatar_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references public.users (id) on delete cascade,
  title text not null,
  status text not null default 'draft' check (status in ('draft', 'pending', 'completed')),
  file_url text,
  created_at timestamptz not null default now()
);

create table if not exists public.signers (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  email text not null,
  name text,
  signed_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'signed', 'declined')),
  signing_token text not null unique,
  created_at timestamptz not null default now()
);

create table if not exists public.audit_log (
  id uuid primary key default gen_random_uuid(),
  document_id uuid not null references public.documents (id) on delete cascade,
  action text not null,
  actor text not null,
  timestamp timestamptz not null default now()
);

create index if not exists documents_owner_id_idx on public.documents (owner_id);
create index if not exists signers_document_id_idx on public.signers (document_id);
create index if not exists audit_log_document_id_idx on public.audit_log (document_id);

-- Keep profile rows in sync with auth.users
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.users (id, email, full_name)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data->>'full_name', '')
  )
  on conflict (id) do update
    set email = excluded.email,
        full_name = excluded.full_name;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Public signing lookup (anon-friendly)
create or replace function public.get_signer_by_token(p_token text)
returns table (
  signer_id uuid,
  document_id uuid,
  email text,
  name text,
  title text,
  file_url text,
  status text,
  signed_at timestamptz
)
language sql
security definer
set search_path = public
as $$
  select
    s.id,
    s.document_id,
    s.email,
    s.name,
    d.title,
    d.file_url,
    s.status,
    s.signed_at
  from public.signers s
  join public.documents d on d.id = s.document_id
  where s.signing_token = p_token
  limit 1;
$$;

grant execute on function public.get_signer_by_token(text) to anon, authenticated;

-- Complete signing + roll up document status
create or replace function public.complete_signing(p_token text, p_signature text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_signer public.signers%rowtype;
  v_pending int;
begin
  if p_signature is null or length(trim(p_signature)) = 0 then
    raise exception 'Signature required';
  end if;

  select * into v_signer from public.signers where signing_token = p_token;
  if not found then
    raise exception 'Invalid signing link';
  end if;
  if v_signer.status = 'signed' then
    raise exception 'Already signed';
  end if;

  update public.signers
  set status = 'signed', signed_at = now()
  where id = v_signer.id;

  insert into public.audit_log (document_id, action, actor, timestamp)
  values (
    v_signer.document_id,
    'signer_completed',
    v_signer.email,
    now()
  );

  select count(*) into v_pending
  from public.signers
  where document_id = v_signer.document_id and status = 'pending';

  if v_pending = 0 then
    update public.documents set status = 'completed' where id = v_signer.document_id;
    insert into public.audit_log (document_id, action, actor, timestamp)
    values (v_signer.document_id, 'document_completed', 'system', now());
  else
    update public.documents set status = 'pending' where id = v_signer.document_id;
  end if;

  return jsonb_build_object('document_id', v_signer.document_id);
end;
$$;

grant execute on function public.complete_signing(text, text) to anon, authenticated;

-- Row Level Security
alter table public.users enable row level security;
alter table public.documents enable row level security;
alter table public.signers enable row level security;
alter table public.audit_log enable row level security;

create policy "Users can view own profile"
  on public.users for select
  using (auth.uid() = id);

create policy "Users can update own profile"
  on public.users for update
  using (auth.uid() = id);

create policy "Owners manage documents"
  on public.documents for all
  using (auth.uid() = owner_id)
  with check (auth.uid() = owner_id);

create policy "Owners read signers"
  on public.signers for select
  using (
    document_id in (select id from public.documents where owner_id = auth.uid())
  );

create policy "Owners insert signers"
  on public.signers for insert
  with check (
    document_id in (select id from public.documents where owner_id = auth.uid())
  );

create policy "Owners update signers"
  on public.signers for update
  using (
    document_id in (select id from public.documents where owner_id = auth.uid())
  );

create policy "Owners read audit"
  on public.audit_log for select
  using (
    document_id in (select id from public.documents where owner_id = auth.uid())
  );

create policy "Owners insert audit"
  on public.audit_log for insert
  with check (
    document_id in (select id from public.documents where owner_id = auth.uid())
  );
