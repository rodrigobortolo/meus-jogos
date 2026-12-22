-- Fecha os jogos: a partir daqui só quem entra com a sua conta vê (antes, qualquer pessoa com o link via).
-- No Supabase: SQL Editor → cole tudo → Run. Pode rodar mais de uma vez. Não apaga nenhum jogo e não precisa de e-mail.
-- A regra "so o dono altera" (criada pelo jogos.sql) já deixa o dono ver, inserir, editar e apagar.

do $$
declare t text;
begin
  foreach t in array array['jogos_spfc', 'escudos_spfc'] loop
    if to_regclass('public.' || t) is not null then
      if not exists (select 1 from pg_policies where schemaname = 'public' and tablename = t and policyname = 'so o dono altera' and cmd = 'ALL') then
        raise exception 'Na tabela % falta a regra "so o dono altera". Nada foi mudado: avise antes de continuar.', t;
      end if;
      execute format('alter table public.%I enable row level security', t);
      execute format('drop policy if exists "todos veem" on public.%I', t);
      execute format('revoke all on public.%I from anon', t);
    end if;
  end loop;
end $$;

-- Confere: deve aparecer só "so o dono altera", uma linha para cada tabela
select tablename as tabela, policyname as regra, cmd as vale_para
from pg_policies where schemaname = 'public' and tablename in ('jogos_spfc', 'escudos_spfc');
