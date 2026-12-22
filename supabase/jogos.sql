-- Tabela dos jogos (de todos os times) e regras de segurança.
-- No Supabase: SQL Editor → cole tudo → troque SEU-EMAIL@exemplo.com pelo seu e-mail (2 vezes) → Run.
-- Troque o e-mail SÓ no SQL Editor: não salve este arquivo com o seu e-mail (o repositório é público).

create table if not exists public.jogos_spfc (
  id            text primary key,          -- data + ordem no dia: 1936-01-25-1 (São Paulo), santos~1936-01-25-1 (outros)
  data          date not null,             -- para ordenar
  j             jsonb not null,            -- o jogo: competição, placar, gols, técnico...
  atualizado_em timestamptz not null default now()
);

create index if not exists jogos_spfc_data on public.jogos_spfc (data);

alter table public.jogos_spfc enable row level security;

-- Quem não entrou não vê nada (até a versão 1.4 os jogos eram públicos)
drop policy if exists "todos veem" on public.jogos_spfc;
revoke all on public.jogos_spfc from anon;

-- Só o dono (logado com este e-mail) pode ver, inserir, editar e apagar
drop policy if exists "so o dono altera" on public.jogos_spfc;
create policy "so o dono altera" on public.jogos_spfc
  for all to authenticated
  using      (lower(auth.jwt() ->> 'email') = lower('SEU-EMAIL@exemplo.com'))
  with check (lower(auth.jwt() ->> 'email') = lower('SEU-EMAIL@exemplo.com'));

-- Permissões da tabela (projetos novos do Supabase não liberam sozinhos)
grant select on public.jogos_spfc to authenticated;
grant insert, update, delete on public.jogos_spfc to authenticated;
