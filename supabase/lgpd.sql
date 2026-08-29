-- ============================================================================
-- Stride · LGPD — direitos do titular (Lei 13.709/2018)
-- Rode no Supabase SQL Editor após profiles.sql.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- Art. 18, VI — Eliminação dos dados (direito ao esquecimento)
-- RPC que o próprio usuário chama (autenticado) para apagar a conta e tudo
-- vinculado. O delete em auth.users dispara o ON DELETE CASCADE de profiles.
-- SECURITY DEFINER: precisa de privilégio para deletar de auth.users.
-- ----------------------------------------------------------------------------
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Não autenticado';
  end if;

  -- ATENÇÃO: tarefas e desafios ficam no banco Neon (separado), não aqui.
  -- Apague-os ANTES via API backend: DELETE /api/account/data (autenticado).
  -- Esta RPC só remove a conta no Supabase (auth.users -> cascata em profiles).

  delete from auth.users where id = uid; -- cascata remove public.profiles
end;
$$;

revoke all on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;

-- ----------------------------------------------------------------------------
-- Art. 18, II — Acesso aos dados (portabilidade)
-- Retorna, em JSON, todos os dados pessoais do titular autenticado.
-- ----------------------------------------------------------------------------
create or replace function public.export_my_data()
returns jsonb
language sql
security definer
set search_path = public
stable
as $$
  select to_jsonb(p.*)
  from public.profiles p
  where p.id = auth.uid();
$$;

revoke all on function public.export_my_data() from public, anon;
grant execute on function public.export_my_data() to authenticated;
