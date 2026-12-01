-- =====================================================================================
-- PAUSA NO ZERO · banco de dados (Supabase / Postgres)
-- Como usar: Supabase → SQL Editor → New query → cole o arquivo INTEIRO → Run.
-- Pode rodar de novo sempre que eu mandar uma versão nova: não apaga contas, cópias nem tentativas.
--
-- Regras do jogo que ficam AQUI no servidor (o celular não consegue burlar):
--   · 3 tentativas por dia (horário de Brasília) + 1 extra no dia em que a sequência fecha 5 dias
--   · a sequência 🔥 (tentativa ou treino contam), os escudos 🧊 e o recorde
--   · a tiragem de cada carta: quando as cópias acabam, acabou
--   · o número da cópia, o dono, holo (erro de até 5 ms) e o "descoberta por" (cópia nº 001)
--   · XP e nível
-- =====================================================================================

create extension if not exists pgcrypto;

-- ------------------------------------------------------------------ catálogo
create table if not exists public.collections (
  id text primary key,                 -- 'ban'
  num int not null,                    -- Coleção 1, 2, 3...
  nome text not null,
  starts_at timestamptz not null       -- quando sai a carta Nº 001 (as outras saem 1 por dia)
);

create table if not exists public.cards (
  id text primary key,                 -- sigla da coleção + número: 'ban001' (a secreta é 'ban000')
  collection_id text not null references public.collections(id),
  num int not null,
  cat int not null check (cat between 1 and 6),
  tipo text not null default 'normal' check (tipo in ('normal', 'especial', 'evento', 'secreta')),
  tiragem int not null check (tiragem > 0),
  issued int not null default 0,       -- quantas cópias já saíram
  win_ms int not null,                 -- erro máximo pra ganhar
  impact_ms int not null default 0,    -- quando o item toca a água (pra conferir se o tempo faz sentido)
  day_offset int,                      -- dias depois do início da coleção (null = secreta)
  hours_live int,                      -- carta relâmpago: só fica X horas
  event_end timestamptz,               -- carta de evento: depois disso não dá mais pra pegar
  release_at timestamptz,              -- calculado por set_collection_start()
  ends_at timestamptz                  -- calculado por set_collection_start()
);

-- ------------------------------------------------------------------ jogadores
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,15}$'),
  bio text not null default '' check (char_length(bio) <= 160),
  avatar jsonb not null default '{}'::jsonb,
  featured text[] not null default '{}',
  xp int not null default 0,
  streak int not null default 0,
  last_day date,
  bonus_day date,
  created_at timestamptz not null default now()
);

create table if not exists public.copies (
  id bigint generated always as identity primary key,
  card_id text not null references public.cards(id) on update cascade,
  owner uuid not null references public.profiles(id) on delete cascade,
  copy_no int not null,
  holo boolean not null default false,
  best_ms int not null,
  created_at timestamptz not null default now(),
  unique (card_id, owner),
  unique (card_id, copy_no)
);
create index if not exists copies_owner on public.copies(owner);
create index if not exists copies_recent on public.copies(created_at desc);

create table if not exists public.attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  card_id text not null references public.cards(id) on update cascade,
  day date not null,
  started_at timestamptz not null default now(),
  finished_at timestamptz,
  ms int,
  won boolean
);
create index if not exists attempts_user_day on public.attempts(user_id, day);

-- ------------------------------------------------------------------ social: privacidade do perfil, selo, seguir e curtidas
alter table public.profiles add column if not exists privacy text not null default 'publico';   -- publico | amigos | privado
alter table public.profiles drop constraint if exists profiles_privacy_check;
alter table public.profiles add constraint profiles_privacy_check check (privacy in ('publico', 'amigos', 'privado'));
alter table public.profiles add column if not exists badge text;   -- 'criador': selo de verificado, boneco exclusivo, fora do ranking
-- sequência: o recorde (vale pros emblemas) e os escudos (até 2; cada um cobre 1 dia sem jogar)
alter table public.profiles add column if not exists best_streak int not null default 0;
alter table public.profiles add column if not exists shields int not null default 0;
alter table public.profiles add column if not exists practices int not null default 0;      -- treinos feitos (emblema)
alter table public.profiles add column if not exists shields_used int not null default 0;   -- vezes que o escudo salvou (emblema)
update public.profiles set best_streak = streak where best_streak < streak;

-- seguir (como no Instagram). Amigos = um segue o outro.
create table if not exists public.follows (
  follower uuid not null references public.profiles(id) on delete cascade,
  followee uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower, followee),
  check (follower <> followee)
);
create index if not exists follows_followee on public.follows(followee);

-- curtidas nas cartas que aparecem no feed
create table if not exists public.likes (
  copy_id bigint not null references public.copies(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (copy_id, user_id)
);

-- ------------------------------------------------------------------ segurança: o catálogo é público; perfis, cópias e o social só pelas funções (respeitam a privacidade)
alter table public.collections enable row level security;
alter table public.cards enable row level security;
alter table public.profiles enable row level security;
alter table public.copies enable row level security;
alter table public.attempts enable row level security;

drop policy if exists "leitura publica" on public.collections;
create policy "leitura publica" on public.collections for select using (true);
drop policy if exists "leitura publica" on public.cards;
create policy "leitura publica" on public.cards for select using (true);
drop policy if exists "leitura publica" on public.profiles;
drop policy if exists "so o dono le" on public.profiles;
create policy "so o dono le" on public.profiles for select using (auth.uid() = id);
drop policy if exists "leitura publica" on public.copies;
drop policy if exists "so o dono le" on public.copies;
create policy "so o dono le" on public.copies for select using (auth.uid() = owner);
alter table public.follows enable row level security;
alter table public.likes enable row level security;
drop policy if exists "so o dono le" on public.attempts;
create policy "so o dono le" on public.attempts for select using (auth.uid() = user_id);

revoke insert, update, delete on public.collections, public.cards, public.profiles, public.copies, public.attempts from anon, authenticated;
revoke all on public.follows, public.likes from anon, authenticated;

-- ------------------------------------------------------------------ ajudantes
create or replace function public.pnz_today() returns date language sql stable
as $$ select (now() at time zone 'America/Sao_Paulo')::date $$;

-- nível: 1 (0 XP), 2 (100), 3 (300), 4 (600), 5 (1000)... cada nível pede 100 XP a mais que o anterior
create or replace function public.pnz_level(x int) returns int language sql immutable
as $$ select floor((1 + sqrt(1 + 8 * greatest(x, 0) / 100.0)) / 2)::int $$;

-- quem vê as cartas de um perfil: o dono; todo mundo se for público; só amigos (um segue o outro) se for "amigos"; ninguém se for privado
create or replace function public.pnz_can_see(p_viewer uuid, p_owner uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select coalesce(p_viewer = p_owner, false) or coalesce((select o.privacy = 'publico' or (o.privacy = 'amigos' and p_viewer is not null
      and exists (select 1 from public.follows where follower = p_viewer and followee = p_owner)
      and exists (select 1 from public.follows where follower = p_owner and followee = p_viewer))
    from public.profiles o where o.id = p_owner), false)
$$;
revoke execute on function public.pnz_can_see(uuid, uuid) from public, anon, authenticated;

-- conta nova → perfil, com o nome de usuário escolhido no cadastro
create or replace function public.pnz_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, username) values (new.id, lower(new.raw_user_meta_data ->> 'username'));
  return new;
end $$;
drop trigger if exists pnz_on_signup on auth.users;
create trigger pnz_on_signup after insert on auth.users for each row execute function public.pnz_new_user();

-- ------------------------------------------------------------------ trocar o nome de usuário (1 vez a cada 30 dias)
alter table public.profiles add column if not exists username_changed_at timestamptz;
-- nomes que não podem ser usados (viram caminhos do site: pausanozero.com.br/<nome>)
create or replace function public.pnz_reserved(p_name text) returns boolean
language sql immutable as $$
  select lower(p_name) = any (array['cards','carrossel','fonts','supabase','midia','capas','index','admin','pausanozero','suporte','api','www','manifest','icon','perfil','album','albuns','hoje','comunidade','criar','entrar','login'])
$$;
create or replace function public.username_free(p_name text) returns boolean
language sql stable security definer set search_path = public as $$
  select lower(p_name) ~ '^[a-z0-9_]{3,15}$' and not public.pnz_reserved(p_name) and not exists (select 1 from public.profiles where username = lower(p_name))
$$;
create or replace function public.rename_username(p_new text) returns json
language plpgsql security definer set search_path = public as $$
declare me uuid := auth.uid(); n text := lower(trim(both from replace(coalesce(p_new, ''), '@', ''))); cur text; last timestamptz;
begin
  if me is null then return json_build_object('erro', 'login'); end if;
  if n !~ '^[a-z0-9_]{3,15}$' then return json_build_object('erro', 'usuario'); end if;
  select username, username_changed_at into cur, last from public.profiles where id = me for update;
  if cur is null then return json_build_object('erro', 'login'); end if;
  if cur = n then return json_build_object('ok', true, 'username', n); end if;
  if public.pnz_reserved(n) then return json_build_object('erro', 'reservado'); end if;
  if last is not null and last > now() - interval '30 days' then
    return json_build_object('erro', 'cedo', 'libera', last + interval '30 days'); end if;
  if exists (select 1 from public.profiles where username = n) then return json_build_object('erro', 'usado'); end if;
  update public.profiles set username = n, username_changed_at = now() where id = me;
  return json_build_object('ok', true, 'username', n, 'antigo', cur);
end $$;
-- quando dá pra trocar de novo (só o próprio jogador vê)
create or replace function public.my_account() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('username', p.username, 'changed_at', p.username_changed_at,
    'libera', case when p.username_changed_at is null or p.username_changed_at <= now() - interval '30 days' then null else p.username_changed_at + interval '30 days' end)
  from public.profiles p where p.id = auth.uid()
$$;
grant execute on function public.username_free(text) to anon, authenticated;
grant execute on function public.rename_username(text), public.my_account() to authenticated;
revoke execute on function public.rename_username(text), public.my_account() from anon;

-- datas da coleção: rode de novo pra mudar o lançamento, ex.: select set_collection_start('ban', '2026-12-05 12:00:00-03');
create or replace function public.set_collection_start(p_col text, p_start timestamptz) returns void
language sql security definer set search_path = public as $$
  update public.collections set starts_at = p_start where id = p_col;
  update public.cards set release_at = case when day_offset is null then null else p_start + make_interval(days => day_offset) end
  where collection_id = p_col;
  -- prazo de cada carta (de todas as coleções): relâmpago fica X horas, evento vai até a data dele,
  -- e toda carta fecha quando a coleção seguinte começa (as cópias que sobraram somem: vira a tiragem final)
  update public.cards k set ends_at = nullif(least(
      coalesce(case when k.hours_live is not null then k.release_at + make_interval(hours => k.hours_live) else k.event_end end, 'infinity'::timestamptz),
      coalesce((select min(c2.starts_at) from public.collections c1 join public.collections c2 on c2.num > c1.num
                where c1.id = k.collection_id and c2.starts_at is not null), 'infinity'::timestamptz)), 'infinity'::timestamptz);
$$;
revoke execute on function public.set_collection_start(text, timestamptz) from public, anon, authenticated;

-- ------------------------------------------------------------------ a sequência 🔥 (como no Duolingo)
-- Conta 1 dia sempre que a pessoa joga: uma tentativa valendo carta OU o treino (que existe todo dia, até sem carta nova).
-- A cada 7 dias seguidos ganha 1 escudo 🧊 (até 2). Faltou um dia? O escudo cobre sozinho e a sequência continua.
-- A cada 5 dias seguidos: +1 tentativa naquele dia.
-- a sequência que vale agora (quem ainda não jogou hoje continua com ela se jogou ontem ou se os escudos cobrem os dias que faltou)
create or replace function public.pnz_streak_now(p_streak int, p_last date, p_shields int) returns int
language sql stable as $$
  select case when p_last is not null and p_last >= public.pnz_today() - 1 - greatest(coalesce(p_shields, 0), 0) then coalesce(p_streak, 0) else 0 end
$$;
-- primeiro jogo do dia: sobe a sequência, gasta escudo se faltou dia, ganha escudo a cada 7, +10 XP
create or replace function public.pnz_touch_day(p_uid uuid) returns json
language plpgsql security definer set search_path = public as $$
declare p public.profiles; d date := public.pnz_today(); miss int; used_sh int := 0; got_sh boolean := false; bonus boolean := false;
begin
  select * into p from public.profiles where id = p_uid for update;
  if not found then return null; end if;
  if p.last_day is not distinct from d then
    return json_build_object('streak', p.streak, 'shields', p.shields, 'best', p.best_streak, 'first', false, 'bonus', false, 'shield_used', 0, 'shield_got', false); end if;
  miss := case when p.last_day is null then null else d - p.last_day - 1 end;
  if miss is null then p.streak := 1;
  elsif miss <= 0 then p.streak := p.streak + 1;
  elsif miss <= p.shields then p.shields := p.shields - miss; used_sh := miss; p.streak := p.streak + 1;
  else p.streak := 1; end if;
  if p.streak % 7 = 0 and p.shields < 2 then p.shields := p.shields + 1; got_sh := true; end if;
  bonus := p.streak % 5 = 0;
  update public.profiles set streak = p.streak, last_day = d, shields = p.shields, best_streak = greatest(best_streak, p.streak), xp = xp + 10,
    shields_used = shields_used + case when used_sh > 0 then 1 else 0 end,
    bonus_day = case when bonus then d else bonus_day end where id = p_uid returning * into p;
  return json_build_object('streak', p.streak, 'shields', p.shields, 'best', p.best_streak, 'first', true, 'bonus', bonus, 'shield_used', used_sh, 'shield_got', got_sh);
end $$;
revoke execute on function public.pnz_touch_day(uuid) from public, anon, authenticated;
create or replace function public.practice_done() returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t json;
begin
  if uid is null then return json_build_object('erro', 'login'); end if;
  t := public.pnz_touch_day(uid);
  update public.profiles set practices = practices + 1 where id = uid;
  return coalesce(t, json_build_object('erro', 'login'));
end $$;

-- ------------------------------------------------------------------ o meu dia: tentativas que sobram e a sequência
create or replace function public.my_day() returns json
language plpgsql stable security definer set search_path = public as $$
declare uid uuid := auth.uid(); p public.profiles; d date := public.pnz_today(); used int; lim int;
begin
  if uid is null then return null; end if;
  select * into p from public.profiles where id = uid;
  if not found then return null; end if;
  select count(*) into used from public.attempts where user_id = uid and day = d;
  lim := 3 + case when p.bonus_day = d then 1 else 0 end;
  return json_build_object('left', greatest(0, lim - used), 'limit', lim, 'used', used,
    'streak', public.pnz_streak_now(p.streak, p.last_day, p.shields), 'played', p.last_day = d, 'shields', p.shields, 'best', greatest(p.best_streak, p.streak), 'today', d);
end $$;

-- ------------------------------------------------------------------ começar uma tentativa (gasta 1 das do dia)
create or replace function public.start_attempt(p_card text) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); c public.cards; p public.profiles; d date := public.pnz_today(); used int; lim int; aid uuid; t json;
begin
  if uid is null then return json_build_object('erro', 'login'); end if;
  select * into c from public.cards where id = p_card;
  if not found or c.release_at is null or c.release_at > now() then return json_build_object('erro', 'indisponivel'); end if;
  if c.ends_at is not null and now() > c.ends_at then return json_build_object('erro', 'encerrada'); end if;
  if c.issued >= c.tiragem and not exists (select 1 from public.copies where owner = uid and card_id = c.id) then return json_build_object('erro', 'esgotada'); end if;
  -- a sequência conta no primeiro jogo do dia (ver pnz_touch_day)
  t := public.pnz_touch_day(uid);
  if t is null then return json_build_object('erro', 'login'); end if;
  select * into p from public.profiles where id = uid;
  select count(*) into used from public.attempts where user_id = uid and day = d;
  lim := 3 + case when p.bonus_day = d then 1 else 0 end;
  if used >= lim then return json_build_object('erro', 'sem_tentativas', 'left', 0); end if;
  insert into public.attempts (user_id, card_id, day) values (uid, c.id, d) returning id into aid;
  return json_build_object('id', aid, 'left', lim - used - 1, 'streak', p.streak, 'bonus', (t->>'bonus')::boolean,
    'shields', p.shields, 'shield_used', (t->>'shield_used')::int, 'shield_got', (t->>'shield_got')::boolean, 'first', (t->>'first')::boolean);
end $$;

-- ------------------------------------------------------------------ terminar a tentativa: confere, entrega a cópia, dá XP
create or replace function public.finish_attempt(p_id uuid, p_ms int) returns json
language plpgsql security definer set search_path = public as $$
declare
  uid uuid := auth.uid(); a public.attempts; c public.cards; cp public.copies; sec public.cards;
  el double precision; v_won boolean; v_holo boolean; was_holo boolean := false; isnew boolean := false; sold boolean := false;
  xpg int := 5; n int; have int; total int; secret text := null; newxp int; first_holo boolean := false;
begin
  if uid is null then return json_build_object('erro', 'login'); end if;
  select * into a from public.attempts where id = p_id and user_id = uid for update;
  if not found or a.finished_at is not null then return json_build_object('erro', 'tentativa'); end if;
  select * into c from public.cards where id = a.card_id for update;
  -- o toque tem que vir depois da contagem (3 s) e da queda; mais de 2 min também não vale
  el := extract(epoch from now() - a.started_at) * 1000;
  if p_ms is null or el < 3000 + c.impact_ms + p_ms - 1500 or el > 120000 then p_ms := 9999; end if;
  v_won := abs(p_ms) <= c.win_ms;
  v_holo := abs(p_ms) <= 5;
  if v_won then
    select * into cp from public.copies where owner = uid and card_id = c.id;
    if found then
      was_holo := cp.holo;
      update public.copies set best_ms = least(best_ms, abs(p_ms)), holo = v_holo or copies.holo where id = cp.id returning * into cp;
      if v_holo and not was_holo then xpg := xpg + 60; first_holo := true; end if;
    elsif c.issued < c.tiragem then
      update public.cards set issued = issued + 1 where id = c.id returning issued into n;
      insert into public.copies (card_id, owner, copy_no, holo, best_ms) values (c.id, uid, n, v_holo, abs(p_ms)) returning * into cp;
      isnew := true; first_holo := v_holo;
      xpg := xpg + 40 + 20 * c.cat + case when v_holo then 60 else 0 end + case when n = 1 then 150 else 0 end;
      -- completou a coleção? ganha a carta secreta
      select count(*) into have from public.copies x join public.cards k on k.id = x.card_id where x.owner = uid and k.collection_id = c.collection_id and k.tipo <> 'secreta';
      select count(*) into total from public.cards where collection_id = c.collection_id and tipo <> 'secreta';
      if have = total then
        select * into sec from public.cards where collection_id = c.collection_id and tipo = 'secreta' for update;
        if found and sec.issued < sec.tiragem and not exists (select 1 from public.copies where owner = uid and card_id = sec.id) then
          update public.cards set issued = issued + 1 where id = sec.id returning issued into n;
          insert into public.copies (card_id, owner, copy_no, holo, best_ms) values (sec.id, uid, n, true, 0);
          secret := sec.id; xpg := xpg + 500;
        end if;
      end if;
    else
      v_won := false; sold := true;
    end if;
  end if;
  update public.attempts set finished_at = now(), ms = p_ms, won = v_won where id = p_id;
  update public.profiles set xp = xp + xpg where id = uid returning xp into newxp;
  return json_build_object('won', v_won, 'ms', p_ms, 'new', isnew, 'sold_out', sold, 'holo', coalesce(cp.holo, false), 'first_holo', first_holo,
    'copy_no', cp.copy_no, 'best_ms', cp.best_ms, 'tiragem', c.tiragem, 'xp_gain', xpg, 'xp', newxp, 'level', public.pnz_level(newxp), 'secret', secret);
end $$;

-- ------------------------------------------------------------------ editar o perfil (descrição, boneco, até 3 cartas em destaque, emblema principal)
-- os números de cada jogador que os emblemas usam (as cópias do criador, nº 000, não contam)
create or replace function public.pnz_emb_stats(p_uid uuid) returns jsonb
language sql stable security definer set search_path = public as $$
  with p as (select * from public.profiles where id = p_uid),
  c as (select x.*, k.cat, k.tipo, k.collection_id, k.hours_live, k.release_at, k.tiragem from public.copies x join public.cards k on k.id = x.card_id where x.owner = p_uid and x.copy_no > 0),
  n as (select * from c where tipo <> 'secreta'),
  a as (select * from public.attempts where user_id = p_uid and finished_at is not null)
  select jsonb_build_object(
    'cards', (select count(*) from n), 'col1', (select count(*) from n where collection_id = 'ban'), 'secret', (select count(*) from c where tipo = 'secreta'),
    'holo', (select count(*) from n where holo), 'zero', (select count(*) from n where best_ms = 0), 'disc', (select count(*) from n where copy_no = 1),
    'maxcat', (select coalesce(max(cat), 0) from n), 'cats', (select count(distinct cat) from n), 'epic', (select count(*) from n where cat >= 4),
    'myth', (select count(*) from n where cat >= 6), 'col1holo', (select count(*) from n where holo and collection_id = 'ban'),
    'zap', (select count(*) from n where hours_live is not null), 'xmas', (select count(*) from n where tipo = 'evento'),
    'last', (select count(*) from n where copy_no = tiragem), 'c007', (select count(*) from n where copy_no = 7),
    'hora', (select count(*) from n where release_at is not null and created_at < release_at + interval '5 minutes'),
    'tries', (select count(*) from a), 'surg', (select count(*) from a where abs(ms) <= 1),
    'night', (select count(*) from a where extract(hour from started_at at time zone 'America/Sao_Paulo') < 5),
    'perfect', (select count(*) from (select day from a group by day having count(*) >= 3 and bool_and(coalesce(won, false))) d),
    'firsttry', (select count(*) from (select distinct on (card_id) card_id, won from a order by card_id, started_at) f where f.won),
    'best', (select greatest(best_streak, streak) from p), 'level', (select public.pnz_level(xp) from p),
    'practices', (select practices from p), 'shields_used', (select shields_used from p),
    'following', (select count(*) from public.follows where follower = p_uid), 'followers', (select count(*) from public.follows where followee = p_uid),
    'friends', (select count(*) from public.follows f where f.follower = p_uid and exists (select 1 from public.follows g where g.follower = f.followee and g.followee = p_uid)),
    'likes_in', (select count(*) from public.likes l join public.copies x on x.id = l.copy_id where x.owner = p_uid), 'likes_out', (select count(*) from public.likes where user_id = p_uid),
    'pioneer', (select case when p.created_at < '2026-12-22 00:00:00-03'::timestamptz then 1 else 0 end from p),
    'cri', (select case when p.badge = 'criador' then 1 else 0 end from p))
$$;
revoke execute on function public.pnz_emb_stats(uuid) from public, anon, authenticated;

-- a tabela dos emblemas: cada um precisa de um número mínimo (é a mesma do site)
create or replace function public.pnz_emb_def() returns table (id text, k text, n int)
language sql immutable as $$ values
  ('fogo3', 'best', 3), ('fogo7', 'best', 7), ('fogo14', 'best', 14), ('fogo30', 'best', 30), ('fogo60', 'best', 60), ('fogo100', 'best', 100), ('gelo', 'shields_used', 1),
  ('primeira', 'cards', 1), ('colec5', 'cards', 5), ('colec10', 'cards', 10), ('colec15', 'cards', 15), ('banheiro', 'col1', 21), ('secreta', 'secret', 1), ('arcoiris', 'cats', 6),
  ('holo1', 'holo', 1), ('holo5', 'holo', 5), ('holo21', 'holo', 21), ('zero', 'zero', 1), ('zero3', 'zero', 3), ('deprimeira', 'firsttry', 5), ('perfeito', 'perfect', 1),
  ('raro', 'maxcat', 3), ('epico', 'maxcat', 4), ('lenda', 'maxcat', 5), ('mitico', 'maxcat', 6), ('trinca', 'epic', 3),
  ('descobridor', 'disc', 1), ('desbravador', 'disc', 3), ('relampago', 'zap', 1), ('natal', 'xmas', 1), ('horah', 'hora', 1), ('pioneiro', 'pioneer', 1),
  ('agente007', 'c007', 1), ('ultima', 'last', 1), ('coruja', 'night', 5), ('cirurgiao', 'surg', 5),
  ('tent10', 'tries', 10), ('tent50', 'tries', 50), ('tent200', 'tries', 200), ('tent500', 'tries', 500), ('treino50', 'practices', 50),
  ('nivel5', 'level', 5), ('nivel10', 'level', 10), ('nivel20', 'level', 20),
  ('turma', 'following', 5), ('panelinha', 'friends', 3), ('curtido', 'likes_in', 10), ('coracao', 'likes_out', 50),
  ('popular', 'followers', 10), ('influente', 'followers', 50), ('famoso', 'followers', 100), ('celebridade', 'followers', 500),
  ('supremo', 'cards', 50), ('semerrar', 'perfect', 7), ('reimitico', 'myth', 3), ('dourado', 'col1holo', 21), ('zeroabs', 'zero', 10), ('maodedeus', 'surg', 25),
  ('desclenda', 'disc', 10), ('mil', 'tries', 1000), ('nivel50', 'level', 50), ('lendaviva', 'best', 365), ('icone', 'followers', 1000),
  ('founder', 'cri', 1)
$$;

-- a pessoa tem esse emblema?
create or replace function public.pnz_emblem_ok(p_uid uuid, p_t text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare d record; s jsonb;
begin
  if coalesce(p_t, '') in ('', 'none') then return true; end if;
  select * into d from public.pnz_emb_def() e where e.id = p_t;
  if not found then return false; end if;
  s := public.pnz_emb_stats(p_uid);
  return coalesce((s ->> d.k)::int, 0) >= d.n;
end $$;
revoke execute on function public.pnz_emblem_ok(uuid, text) from public, anon, authenticated;

-- salvar o perfil: o emblema do nome (t) e a vitrine (v: até 3) só ficam se a pessoa tiver
create or replace function public.update_profile(p_bio text, p_avatar jsonb, p_featured text[]) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); av jsonb := coalesce(p_avatar, '{}'::jsonb) - 'x'; vv jsonb := '[]'::jsonb; e jsonb;
begin
  if uid is null then return json_build_object('erro', 'login'); end if;
  if char_length(coalesce(p_bio, '')) > 160 then return json_build_object('erro', 'bio'); end if;
  if coalesce(cardinality(p_featured), 0) > 3 then return json_build_object('erro', 'destaques'); end if;
  if length(coalesce(p_avatar, '{}'::jsonb)::text) > 400 then return json_build_object('erro', 'boneco'); end if;
  if exists (select 1 from unnest(coalesce(p_featured, '{}')) f where not exists (select 1 from public.copies where owner = uid and card_id = f)) then
    return json_build_object('erro', 'destaques'); end if;
  if av ? 't' and (jsonb_typeof(av -> 't') <> 'string' or not coalesce(public.pnz_emblem_ok(uid, av ->> 't'), false)) then av := av - 't'; end if;
  if av ? 'v' then
    if jsonb_typeof(av -> 'v') = 'array' then
      for e in select value from jsonb_array_elements(av -> 'v') loop
        if jsonb_typeof(e) = 'string' and e #>> '{}' not in ('none', 'founder') and jsonb_array_length(vv) < 3 and not vv @> jsonb_build_array(e) and coalesce(public.pnz_emblem_ok(uid, e #>> '{}'), false) then vv := vv || jsonb_build_array(e); end if;
      end loop;
    end if;
    av := jsonb_set(av, '{v}', vv);
  end if;
  if av ? 'e' and not coalesce(av ->> 'e' in ('v', 'a', 'n') and jsonb_typeof(av -> 'e') = 'string', false) then av := av - 'e'; end if;
  update public.profiles set bio = coalesce(p_bio, ''), featured = coalesce(p_featured, '{}'),
    avatar = case when badge = 'criador' then av || '{"x": "criador"}'::jsonb else av end
  where id = uid;
  return json_build_object('ok', true, 'emblema', av ->> 't', 'vitrine', av -> 'v');
end $$;

-- ------------------------------------------------------------------ leitura: um jogador, o feed, o ranking, a busca, quem descobriu cada carta
create or replace function public.player(p_name text) returns json
language sql stable security definer set search_path = public as $$
  with s as (
    select p.*, public.pnz_can_see(auth.uid(), p.id) as vis,
      exists (select 1 from public.follows f where f.follower = auth.uid() and f.followee = p.id) as eu_sigo,
      exists (select 1 from public.follows f where f.follower = p.id and f.followee = auth.uid()) as me_segue,
      (select count(*) from public.follows f where f.followee = p.id) as seguidores,
      (select count(*) from public.follows f where f.follower = p.id) as seguindo
    from public.profiles p where p.username = lower(p_name))
  select json_build_object('username', s.username, 'bio', s.bio, 'avatar', s.avatar, 'badge', s.badge, 'privacy', s.privacy,
    'level', public.pnz_level(s.xp), 'since', s.created_at, 'locked', not s.vis,
    'followers', s.seguidores, 'following', s.seguindo, 'i_follow', s.eu_sigo, 'follows_me', s.me_segue,
    'featured', case when s.vis then s.featured else '{}'::text[] end, 'xp', case when s.vis then s.xp else 0 end,
    -- a sequência aparece pra todo mundo (como no Duolingo); o resto (tentativas, curtidas) só pra quem vê as cartas
    'streak', public.pnz_streak_now(s.streak, s.last_day, s.shields), 'played_today', coalesce(s.last_day = public.pnz_today(), false),
    'best_streak', greatest(s.best_streak, public.pnz_streak_now(s.streak, s.last_day, s.shields)),
    'shields', case when s.id = auth.uid() then s.shields else null end,
    'tries', case when s.vis then (select count(*) from public.attempts a where a.user_id = s.id and a.finished_at is not null) else 0 end,
    'likes_in', case when s.vis then (select count(*) from public.likes l join public.copies c on c.id = l.copy_id where c.owner = s.id) else 0 end,
    'est', case when s.vis then public.pnz_emb_stats(s.id) else null end,
    'copies', case when not s.vis then '[]'::json else coalesce((select json_agg(json_build_object('card_id', c.card_id, 'copy_no', c.copy_no, 'holo', c.holo, 'best_ms', c.best_ms,
        'at', case when c.copy_no = 0 then greatest(c.created_at, v.vis) else c.created_at end) order by c.card_id)
      from public.copies c join public.cards k on k.id = c.card_id
      cross join lateral (select coalesce(k.release_at, (select max(k2.release_at) from public.cards k2 where k2.collection_id = k.collection_id)) as vis) v
      -- a cópia do criador (nº 000) só aparece quando a carta sai (a secreta, quando sai a última da coleção)
      where c.owner = s.id and (c.copy_no > 0 or v.vis <= now())), '[]'::json) end)
  from s
$$;

drop function if exists public.feed(int);
-- (a lista de colunas mudou: ganhou a sequência de cada jogador)
drop function if exists public.feed(int, text);
create or replace function public.feed(p_limit int default 30, p_scope text default 'todos')
returns table (copy_id bigint, username text, avatar jsonb, badge text, card_id text, copy_no int, holo boolean, best_ms int, created_at timestamptz, likes bigint, liked boolean, streak int)
language sql stable security definer set search_path = public as $$
  select c.id, p.username, p.avatar, p.badge, c.card_id, c.copy_no, c.holo, c.best_ms, c.created_at,
    (select count(*) from public.likes l where l.copy_id = c.id),
    exists (select 1 from public.likes l where l.copy_id = c.id and l.user_id = auth.uid()),
    public.pnz_streak_now(p.streak, p.last_day, p.shields)
  from public.copies c join public.profiles p on p.id = c.owner
  where c.copy_no > 0 and case when p_scope = 'seguindo'
    then (p.id = auth.uid() or exists (select 1 from public.follows f where f.follower = auth.uid() and f.followee = p.id)) and public.pnz_can_see(auth.uid(), p.id)
    else p.privacy = 'publico' end
  order by c.created_at desc limit least(greatest(p_limit, 1), 100)
$$;

drop function if exists public.ranking(int);
create or replace function public.ranking(p_limit int default 50) returns table (username text, avatar jsonb, xp int, level int, cards bigint, holos bigint, streak int)
language sql stable security definer set search_path = public as $$
  select p.username, p.avatar, p.xp, public.pnz_level(p.xp), count(c.id), count(c.id) filter (where c.holo), public.pnz_streak_now(p.streak, p.last_day, p.shields)
  from public.profiles p left join public.copies c on c.owner = p.id and c.copy_no > 0
  where p.badge is null and p.privacy = 'publico'
  group by p.id order by p.xp desc, count(c.id) desc, p.created_at limit least(greatest(p_limit, 1), 100)
$$;

drop function if exists public.search_players(text);
create or replace function public.search_players(p_q text) returns table (username text, avatar jsonb, xp int, level int, badge text, streak int)
language sql stable security definer set search_path = public as $$
  select p.username, p.avatar, p.xp, public.pnz_level(p.xp), p.badge, public.pnz_streak_now(p.streak, p.last_day, p.shields) from public.profiles p
  where p.username like replace(replace(lower(p_q), '_', '\_'), '%', '\%') || '%' order by p.xp desc limit 20
$$;

create or replace function public.discoverers() returns table (card_id text, username text)
language sql stable security definer set search_path = public as $$
  select c.card_id, p.username from public.copies c join public.profiles p on p.id = c.owner where c.copy_no = 1
$$;

-- ------------------------------------------------------------------ social: seguir, listas, curtir, privacidade
create or replace function public.follow(p_name text, p_on boolean default true) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); t uuid;
begin
  if uid is null then return json_build_object('erro', 'login'); end if;
  select id into t from public.profiles where username = lower(p_name);
  if t is null or t = uid then return json_build_object('erro', 'perfil'); end if;
  if p_on then insert into public.follows (follower, followee) values (uid, t) on conflict do nothing;
  else delete from public.follows where follower = uid and followee = t; end if;
  return json_build_object('ok', true, 'i_follow', p_on, 'follows_me', exists (select 1 from public.follows where follower = t and followee = uid),
    'followers', (select count(*) from public.follows where followee = t));
end $$;

drop function if exists public.follow_list(text, text);
create or replace function public.follow_list(p_name text, p_kind text default 'seguidores') returns table (username text, avatar jsonb, badge text, level int, streak int)
language sql stable security definer set search_path = public as $$
  select q.username, q.avatar, q.badge, public.pnz_level(q.xp), public.pnz_streak_now(q.streak, q.last_day, q.shields)
  from public.profiles o
  join public.follows f on case when p_kind = 'seguindo' then f.follower = o.id else f.followee = o.id end
  join public.profiles q on q.id = case when p_kind = 'seguindo' then f.followee else f.follower end
  where o.username = lower(p_name) and public.pnz_can_see(auth.uid(), o.id)
  order by f.created_at desc limit 200
$$;

create or replace function public.toggle_like(p_copy bigint) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid(); o uuid; liga boolean;
begin
  if uid is null then return json_build_object('erro', 'login'); end if;
  select owner into o from public.copies where id = p_copy and copy_no > 0;
  if o is null or not public.pnz_can_see(uid, o) then return json_build_object('erro', 'perfil'); end if;
  if exists (select 1 from public.likes where copy_id = p_copy and user_id = uid) then
    delete from public.likes where copy_id = p_copy and user_id = uid; liga := false;
  else insert into public.likes (copy_id, user_id) values (p_copy, uid); liga := true; end if;
  return json_build_object('liked', liga, 'likes', (select count(*) from public.likes where copy_id = p_copy));
end $$;

create or replace function public.set_privacy(p_privacy text) returns json
language plpgsql security definer set search_path = public as $$
declare uid uuid := auth.uid();
begin
  if uid is null then return json_build_object('erro', 'login'); end if;
  if p_privacy not in ('publico', 'amigos', 'privado') then return json_build_object('erro', 'privacidade'); end if;
  update public.profiles set privacy = p_privacy where id = uid;
  return json_build_object('ok', true, 'privacy', p_privacy);
end $$;

-- ------------------------------------------------------------------ entrar com o nome de usuário (além do e-mail)
-- devolve o e-mail da conta SÓ se a senha estiver certa (ninguém descobre o e-mail de outro jogador pelo nome).
-- Depois de 8 senhas erradas no mesmo nome em 15 minutos, bloqueia por um tempo.
create table if not exists public.login_fails (username text not null, at timestamptz not null default now());
create index if not exists login_fails_user on public.login_fails(username, at);
alter table public.login_fails enable row level security;
revoke all on public.login_fails from anon, authenticated;
create or replace function public.login_email(p_login text, p_password text) returns json
language plpgsql security definer set search_path = public, extensions, auth as $$
declare u text := lower(trim(coalesce(p_login, ''))); em text; pw text; n int;
begin
  delete from public.login_fails where at < now() - interval '1 day';
  select count(*) into n from public.login_fails where username = u and at > now() - interval '15 minutes';
  if n >= 8 then return json_build_object('erro', 'espera'); end if;
  select a.email, a.encrypted_password into em, pw from public.profiles p join auth.users a on a.id = p.id where p.username = u;
  if em is null or pw is null or pw = '' or crypt(coalesce(p_password, ''), pw) <> pw then
    insert into public.login_fails (username) values (u); return json_build_object('erro', 'senha'); end if;
  return json_build_object('email', em);
end $$;

-- ------------------------------------------------------------------ cópia do criador (nº 000): holo, 0 ms, fora da tiragem, em toda carta nova (pra quem tem o selo 'criador')
create or replace function public.pnz_copia_criador() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.copies (card_id, owner, copy_no, holo, best_ms)
  select new.id, p.id, 0, true, 0 from public.profiles p where p.badge = 'criador'
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists pnz_copia_criador on public.cards;
create trigger pnz_copia_criador after insert on public.cards for each row execute function public.pnz_copia_criador();
revoke execute on function public.pnz_copia_criador() from public, anon, authenticated;

-- ------------------------------------------------------------------ acesso pela API do site (explícito: funciona mesmo com "Grant API access to new tables" desmarcado)
grant usage on schema public to anon, authenticated;
grant select on public.collections, public.cards to anon, authenticated;
grant select on public.profiles, public.copies to authenticated;
revoke select on public.profiles, public.copies from anon;
grant select on public.attempts to authenticated;
grant execute on function public.login_email(text, text), public.username_free(text), public.player(text), public.feed(int, text), public.follow_list(text, text), public.ranking(int), public.search_players(text), public.discoverers(), public.pnz_level(int), public.pnz_today() to anon, authenticated;
grant execute on function public.my_day(), public.start_attempt(text), public.finish_attempt(uuid, int), public.update_profile(text, jsonb, text[]),
  public.follow(text, boolean), public.toggle_like(bigint), public.set_privacy(text), public.practice_done() to authenticated;
revoke execute on function public.my_day(), public.start_attempt(text), public.finish_attempt(uuid, int), public.update_profile(text, jsonb, text[]),
  public.follow(text, boolean), public.toggle_like(bigint), public.set_privacy(text), public.practice_done() from anon;
grant execute on function public.pnz_streak_now(int, date, int) to anon, authenticated;

-- ------------------------------------------------------------------ dados: a coleção e as cartas (gerado a partir do eps.js do estúdio)
insert into public.collections (id, num, nome, starts_at) values
  ('ban', 1, 'BANHEIRO', '2026-12-01 12:00:00-03:00'::timestamptz)
on conflict (id) do update set num = excluded.num, nome = excluded.nome;

insert into public.cards (id, collection_id, num, cat, tipo, tiragem, win_ms, impact_ms, day_offset, hours_live, event_end) values
  ('ban001', 'ban', 1, 1, 'normal', 250, 60, 1800, 0, null, null),
  ('ban002', 'ban', 2, 1, 'normal', 250, 60, 1767, 1, null, null),
  ('ban003', 'ban', 3, 1, 'normal', 250, 60, 1867, 2, null, null),
  ('ban004', 'ban', 4, 1, 'normal', 250, 60, 1867, 3, null, null),
  ('ban005', 'ban', 5, 2, 'normal', 150, 50, 1767, 4, null, null),
  ('ban006', 'ban', 6, 2, 'normal', 150, 50, 1667, 5, null, null),
  ('ban007', 'ban', 7, 2, 'normal', 150, 50, 1567, 6, null, null),
  ('ban008', 'ban', 8, 2, 'normal', 150, 50, 1867, 7, null, null),
  ('ban009', 'ban', 9, 3, 'normal', 75, 40, 1533, 8, null, null),
  ('ban010', 'ban', 10, 3, 'normal', 75, 40, 1867, 9, null, null),
  ('ban011', 'ban', 11, 3, 'normal', 75, 40, 1467, 10, null, null),
  ('ban012', 'ban', 12, 3, 'normal', 75, 40, 1733, 11, 24, null),
  ('ban013', 'ban', 13, 4, 'normal', 40, 30, 1467, 12, null, null),
  ('ban014', 'ban', 14, 5, 'especial', 25, 22, 1600, 13, null, null),
  ('ban015', 'ban', 15, 4, 'normal', 40, 30, 1833, 14, null, null),
  ('ban016', 'ban', 16, 4, 'normal', 40, 30, 1433, 15, null, null),
  ('ban017', 'ban', 17, 4, 'normal', 40, 30, 1867, 16, null, null),
  ('ban018', 'ban', 18, 5, 'normal', 15, 22, 1567, 17, null, null),
  ('ban019', 'ban', 19, 3, 'evento', 100, 40, 1633, 18, null, '2026-12-26 00:00:00-03'::timestamptz),
  ('ban020', 'ban', 20, 5, 'normal', 15, 22, 1667, 19, null, null),
  ('ban021', 'ban', 21, 6, 'normal', 5, 15, 1800, 20, null, null),
  ('ban022', 'ban', 22, 6, 'secreta', 5, 0, 0, null, null, null)
on conflict (id) do update set collection_id = excluded.collection_id, num = excluded.num, cat = excluded.cat, tipo = excluded.tipo, tiragem = excluded.tiragem, win_ms = excluded.win_ms,
  impact_ms = excluded.impact_ms, day_offset = excluded.day_offset, hours_live = excluded.hours_live, event_end = excluded.event_end;

-- calcula as datas de cada carta a partir do início da coleção
select public.set_collection_start(id, starts_at) from public.collections;
-- cópias do criador das cartas que já existem
insert into public.copies (card_id, owner, copy_no, holo, best_ms)
select k.id, p.id, 0, true, 0 from public.cards k cross join public.profiles p where p.badge = 'criador'
on conflict do nothing;
