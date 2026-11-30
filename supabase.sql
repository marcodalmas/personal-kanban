-- Personal Kanban — tabelle e funzioni su Supabase.
-- Da eseguire una volta in: progetto Supabase → SQL Editor → New query → incolla tutto → Run.
-- Si può usare lo stesso progetto del Bilancio: le tabelle hanno nomi diversi e non si toccano.
--
-- Cosa c'è sul server:
--   kanban_records  le card, i contenitori, i tag e i modelli, CIFRATI sul dispositivo (illeggibili qui)
--   kanban_link     il collegamento con il Comando Rapido (solo l'impronta del codice segreto, mai il codice)
--   kanban_cal_ops  la coda degli eventi da creare o cancellare in Calendario (titolo e orari, in chiaro)
--   kanban_events   gli orari occupati letti da Calendario (senza titoli, senza partecipanti, senza note)

-- 1. Dati dell'app (cifrati) ------------------------------------------------------------------
create table if not exists public.kanban_records (
  user_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id        text not null,
  updated   bigint not null,
  deleted   boolean not null default false,
  iv        text not null default '',
  ct        text not null,
  server_ts timestamptz not null default now(),
  primary key (user_id, id)
);
create index if not exists kanban_records_user_ts on public.kanban_records (user_id, server_ts);

alter table public.kanban_records enable row level security;
drop policy if exists "kr_select_own" on public.kanban_records;
drop policy if exists "kr_insert_own" on public.kanban_records;
drop policy if exists "kr_update_own" on public.kanban_records;
drop policy if exists "kr_delete_own" on public.kanban_records;
create policy "kr_select_own" on public.kanban_records for select to authenticated using (auth.uid() = user_id);
create policy "kr_insert_own" on public.kanban_records for insert to authenticated with check (auth.uid() = user_id);
create policy "kr_update_own" on public.kanban_records for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "kr_delete_own" on public.kanban_records for delete to authenticated using (auth.uid() = user_id);
grant select, insert, update, delete on public.kanban_records to authenticated;
revoke all on public.kanban_records from anon;

create or replace function public.kanban_records_touch() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.server_ts := now();
  return new;
end $$;
drop trigger if exists kanban_records_touch on public.kanban_records;
create trigger kanban_records_touch before insert or update on public.kanban_records
for each row execute function public.kanban_records_touch();

-- 2. Collegamento con il Comando Rapido -------------------------------------------------------
create table if not exists public.kanban_link (
  user_id    uuid primary key references auth.users(id) on delete cascade,
  token_hash text not null unique,
  tz         text not null default 'Europe/Rome',
  last_push  timestamptz,
  range_from timestamptz,
  range_to   timestamptz,
  created    timestamptz not null default now()
);
alter table public.kanban_link enable row level security;
drop policy if exists "kl_select_own" on public.kanban_link;
create policy "kl_select_own" on public.kanban_link for select to authenticated using (auth.uid() = user_id);
grant select on public.kanban_link to authenticated;
revoke all on public.kanban_link from anon;

-- 3. Coda degli eventi da scrivere in Calendario ---------------------------------------------
create table if not exists public.kanban_cal_ops (
  user_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  id       text not null,
  card_id  text not null,
  kind     text not null check (kind in ('create', 'delete')),
  title    text not null default '',
  starts   timestamptz,
  ends     timestamptz,
  created  timestamptz not null default now(),
  done_at  timestamptz,
  primary key (user_id, id)
);
create index if not exists kanban_cal_ops_pending on public.kanban_cal_ops (user_id, done_at, created);
alter table public.kanban_cal_ops enable row level security;
drop policy if exists "ko_select_own" on public.kanban_cal_ops;
drop policy if exists "ko_insert_own" on public.kanban_cal_ops;
drop policy if exists "ko_delete_own" on public.kanban_cal_ops;
create policy "ko_select_own" on public.kanban_cal_ops for select to authenticated using (auth.uid() = user_id);
create policy "ko_insert_own" on public.kanban_cal_ops for insert to authenticated with check (auth.uid() = user_id);
create policy "ko_delete_own" on public.kanban_cal_ops for delete to authenticated using (auth.uid() = user_id);
grant select, insert, delete on public.kanban_cal_ops to authenticated;
revoke all on public.kanban_cal_ops from anon;

-- 4. Orari occupati letti da Calendario ------------------------------------------------------
create table if not exists public.kanban_events (
  user_id  uuid not null references auth.users(id) on delete cascade,
  starts   timestamptz not null,
  ends     timestamptz not null,
  all_day  boolean not null default false,
  calendar text not null default '',
  card_id  text
);
create index if not exists kanban_events_user on public.kanban_events (user_id, starts);
alter table public.kanban_events enable row level security;
drop policy if exists "ke_select_own" on public.kanban_events;
create policy "ke_select_own" on public.kanban_events for select to authenticated using (auth.uid() = user_id);
grant select on public.kanban_events to authenticated;
revoke all on public.kanban_events from anon;

-- 5. Funzioni ---------------------------------------------------------------------------------
-- L'app registra l'impronta del codice segreto (il codice resta solo nel Comando Rapido).
create or replace function public.kanban_set_token(p_hash text, p_tz text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Accesso richiesto'; end if;
  if p_hash !~ '^[0-9a-f]{64}$' then raise exception 'Impronta non valida'; end if;
  insert into public.kanban_link (user_id, token_hash, tz)
  values (auth.uid(), p_hash, coalesce(nullif(p_tz, ''), 'Europe/Rome'))
  on conflict (user_id) do update set token_hash = excluded.token_hash, tz = excluded.tz;
end $$;

create or replace function public.kanban_user_from_token(p_token text)
returns public.kanban_link language plpgsql security definer set search_path = '' as $$
declare r public.kanban_link;
begin
  select * into r from public.kanban_link
   where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex');
  if not found then raise exception 'Codice del Comando Rapido non valido: rigeneralo nelle impostazioni dell''app.'; end if;
  return r;
end $$;

-- Il Comando Rapido scarica gli eventi da creare o cancellare (orari nel fuso dell'utente).
create or replace function public.kanban_pull(p_token text)
returns json language plpgsql security definer set search_path = '' as $$
declare l public.kanban_link; out json;
begin
  l := public.kanban_user_from_token(p_token);
  select coalesce(json_agg(json_build_object(
           'id', o.id,
           'kind', o.kind,
           'card', o.card_id,
           'title', o.title,
           'start', coalesce(to_char(o.starts at time zone l.tz, 'YYYY-MM-DD HH24:MI'), ''),
           'end', coalesce(to_char(o.ends at time zone l.tz, 'YYYY-MM-DD HH24:MI'), ''),
           'note', 'kanban:' || o.card_id
         ) order by o.created, o.id), '[]'::json)
    into out
    from public.kanban_cal_ops o
   where o.user_id = l.user_id and o.done_at is null;
  return out;
end $$;

-- Il Comando Rapido conferma le operazioni fatte e invia gli orari occupati.
-- p_done:   un id di operazione per riga
-- p_events: una riga per evento: inizio|fine|tutto il giorno|calendario|kanban:id (l'ultimo campo può essere vuoto)
create or replace function public.kanban_push(p_token text, p_done text, p_events text)
returns json language plpgsql security definer set search_path = '' as $$
declare
  l public.kanban_link;
  line text; parts text[]; n int; s timestamptz; e timestamptz; ad text; cal text; card text;
  done_n int := 0; ev_n int := 0; skipped int := 0; mn timestamptz; mx timestamptz;
begin
  l := public.kanban_user_from_token(p_token);
  if length(coalesce(p_events, '')) > 2000000 then raise exception 'Troppi eventi'; end if;

  update public.kanban_cal_ops set done_at = now()
   where user_id = l.user_id and done_at is null
     and id = any (select btrim(x) from unnest(string_to_array(replace(coalesce(p_done, ''), E'\r', ''), E'\n')) x where btrim(x) <> '');
  get diagnostics done_n = row_count;

  delete from public.kanban_events where user_id = l.user_id;
  foreach line in array string_to_array(replace(coalesce(p_events, ''), E'\r', ''), E'\n') loop
    line := btrim(line);
    continue when line = '';
    parts := string_to_array(line, '|');
    n := coalesce(array_length(parts, 1), 0);
    if n < 4 then skipped := skipped + 1; continue; end if;
    -- Con fuso indicato (…+01:00 o Z) vale quello; senza, è l'ora locale dell'utente.
    begin
      if btrim(parts[1]) ~ '(Z|z|[+-][0-9]{2}(:?[0-9]{2})?)$' then s := btrim(parts[1])::timestamptz;
      else s := (btrim(parts[1])::timestamp) at time zone l.tz; end if;
      if btrim(parts[2]) ~ '(Z|z|[+-][0-9]{2}(:?[0-9]{2})?)$' then e := btrim(parts[2])::timestamptz;
      else e := (btrim(parts[2])::timestamp) at time zone l.tz; end if;
    exception when others then
      skipped := skipped + 1; continue;
    end;
    ad := lower(btrim(parts[3]));
    if n >= 5 then
      cal := btrim(array_to_string(parts[4:n - 1], '|'));
      card := substring(parts[n] from 'kanban:([0-9A-Za-z_-]+)');
    else
      cal := btrim(parts[4]); card := null;
    end if;
    insert into public.kanban_events (user_id, starts, ends, all_day, calendar, card_id)
    values (l.user_id, s, greatest(e, s), ad in ('1', 'true', 'sì', 'si', 'yes', 'vero'), coalesce(cal, ''), card);
    ev_n := ev_n + 1;
    mn := least(coalesce(mn, s), s); mx := greatest(coalesce(mx, e), e);
  end loop;

  update public.kanban_link set last_push = now(), range_from = mn, range_to = mx where user_id = l.user_id;
  -- Pulizia: le operazioni completate da più di 30 giorni non servono più.
  delete from public.kanban_cal_ops where user_id = l.user_id and done_at < now() - interval '30 days';
  return json_build_object('ok', true, 'operazioni', done_n, 'eventi', ev_n, 'scartati', skipped);
end $$;

revoke all on function public.kanban_set_token(text, text) from public, anon;
revoke all on function public.kanban_user_from_token(text) from public, anon, authenticated;
revoke all on function public.kanban_pull(text) from public;
revoke all on function public.kanban_push(text, text, text) from public;
grant execute on function public.kanban_set_token(text, text) to authenticated;
grant execute on function public.kanban_pull(text) to anon, authenticated;
grant execute on function public.kanban_push(text, text, text) to anon, authenticated;
