-- ============================================================================
-- Stride · Auth Social — schema de perfis, trigger de criação e RLS
-- Rode no Supabase: SQL Editor > New query > cole tudo > Run.
-- Idempotente: pode rodar mais de uma vez sem erro.
-- ============================================================================

-- 1) Tabela de perfis (1:1 com auth.users) -----------------------------------
create table if not exists public.profiles (
  id          uuid        primary key references auth.users (id) on delete cascade,
  email       text,
  full_name   text,
  avatar_url  text,
  created_at  timestamptz not null default now()
);

comment on table public.profiles is 'Perfil público espelhando auth.users.';

-- 2) Função + trigger: cria o perfil no primeiro login -----------------------
-- SECURITY DEFINER para conseguir inserir em public.profiles a partir do
-- schema auth. search_path fixo evita hijacking de função.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    new.email,
    coalesce(
      new.raw_user_meta_data ->> 'full_name',
      new.raw_user_meta_data ->> 'name'
    ),
    coalesce(
      new.raw_user_meta_data ->> 'avatar_url',
      new.raw_user_meta_data ->> 'picture'
    )
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 3) Row Level Security ------------------------------------------------------
alter table public.profiles enable row level security;

-- Leitura: usuário só enxerga o PRÓPRIO perfil (LGPD Art. 6º — minimização).
-- Evita vazar email/nome de todos os usuários para qualquer conta autenticada.
drop policy if exists "Perfis visíveis para autenticados" on public.profiles; -- política antiga (ampla)
drop policy if exists "Lê apenas o próprio perfil" on public.profiles;
create policy "Lê apenas o próprio perfil"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

-- Update: usuário só altera o próprio perfil.
drop policy if exists "Atualiza apenas o próprio perfil" on public.profiles;
create policy "Atualiza apenas o próprio perfil"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);
