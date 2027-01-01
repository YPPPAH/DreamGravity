-- DreamGravity database. Run the whole file in the Supabase SQL editor. It can be run again safely.
--
-- The browser never writes here. Players may read their own save; every change goes through the
-- "play" Edge Function, which runs the game's rules with the server's clock and uses the service key.

-- ---------------------------------------------------------------- saves: one row per player
create table if not exists public.saves (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    data       jsonb not null,
    rev        bigint not null default 1,
    lock_until timestamptz,
    updated_at timestamptz not null default now()
);
alter table public.saves add column if not exists lock_until timestamptz;
alter table public.saves alter column user_id drop default;
alter table public.saves drop constraint if exists saves_size;
alter table public.saves add constraint saves_size check (pg_column_size(data) < 2000000);

alter table public.saves enable row level security;
revoke all on public.saves from anon, authenticated;
grant select on public.saves to authenticated;

drop policy if exists "own save: read" on public.saves;
-- ((select auth.uid()): worked out once a query, not again for every row)
create policy "own save: read" on public.saves for select to authenticated using ((select auth.uid()) = user_id);
-- players can no longer create or change a save themselves
drop policy if exists "own save: create" on public.saves;
drop policy if exists "own save: change" on public.saves;

create or replace function public.saves_touch() returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end $$;
drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before update on public.saves for each row execute function public.saves_touch();

-- ---------------------------------------------------------------- card numbers and the ledger
-- serials: how many cards of each count exist. A count is a card design ('ember_fox') or the golden or
-- rainbow cards of one ('ember_fox__gold'): each is numbered from 1 by itself. cards: every card ever
-- created (card_id is its count) and who it was created for. A card is real only if it is in this
-- ledger. Only the server can add to either.
create table if not exists public.serials (
    card_id text primary key,
    n       bigint not null default 0
);
create table if not exists public.cards (
    card_id    text not null,
    n          bigint not null,
    owner      uuid not null references auth.users (id) on delete cascade,
    created_at timestamptz not null default now(),
    primary key (card_id, n)
);
create index if not exists cards_owner on public.cards (owner);

alter table public.serials enable row level security;
alter table public.cards enable row level security;
revoke all on public.serials, public.cards from anon, authenticated;
-- (how many of each card there are is for everybody; who holds which is the server's alone: the Market keeps its
-- sellers' and buyers' names to itself)
grant select on public.serials to anon, authenticated;
drop policy if exists "serials: read" on public.serials;
create policy "serials: read" on public.serials for select to anon, authenticated using (true);
drop policy if exists "cards: read" on public.cards;

create or replace function public.mint_cards(owner uuid, ids text[]) returns bigint[]
language plpgsql security definer set search_path = public as $$
declare
    result bigint[] := '{}';
    card   text;
    got    bigint;
begin
    -- (not waiting for the disk, as play_begin and save_write: a number lost in a crash goes with the save that
    -- used it, written after it, so none is ever given twice)
    perform set_config('synchronous_commit', 'off', true);
    if ids is null or coalesce(array_length(ids, 1), 0) = 0 or array_length(ids, 1) > 12 then
        raise exception 'mint_cards: between 1 and 12 cards at a time';
    end if;
    foreach card in array ids loop
        if card !~ '^[a-z][a-z_]{1,40}$' then
            raise exception 'mint_cards: not a card id';
        end if;
        insert into public.serials as s (card_id, n) values (card, 1)
            on conflict (card_id) do update set n = s.n + 1
            returning s.n into got;
        insert into public.cards (card_id, n, owner) values (card, got, mint_cards.owner);
        result := result || got;
    end loop;
    return result;
end $$;
revoke all on function public.mint_cards(uuid, text[]) from public, anon, authenticated;
grant execute on function public.mint_cards(uuid, text[]) to service_role;

-- The server (the "play" function, with the service key) works on all three tables. Newer projects do
-- not grant this by themselves.
grant select, insert, update, delete on public.saves, public.serials, public.cards to service_role;

-- the old way of taking numbers straight from the browser is gone
drop function if exists public.take_serials(text[]);

-- ---------------------------------------------------------------- a save's cards: a row each
-- The cards a player holds are kept apart from the rest of their save: one row a card, `card` packed (what
-- its uid says, and empty qualities and no XP, left out: js/game/cardrows.js). A move then writes only the
-- cards it changed, not the whole inventory. A save that still holds its cards inside `data` (from before
-- this) is read as it is, and its cards are moved to rows when it is next written.
create table if not exists public.save_cards (
    user_id uuid not null references auth.users (id) on delete cascade,
    uid     text not null,
    card    jsonb not null,
    primary key (user_id, uid)
);
alter table public.save_cards enable row level security;
revoke all on public.save_cards from anon, authenticated;
grant select, insert, update, delete on public.save_cards to service_role;

-- the save locked for one request (null when another holds it), with its cards from their rows in one go:
-- { data, rev, cards } (cards null: the save holds them itself)
create or replace function public.save_lock(p_user uuid, p_now timestamptz, p_until timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_data jsonb;
    v_rev  bigint;
begin
    update public.saves set lock_until = p_until
        where user_id = p_user and (lock_until is null or lock_until < p_now)
        returning data, rev into v_data, v_rev;
    if not found then return null; end if;
    return jsonb_build_object('data', v_data, 'rev', v_rev, 'cards',
        case when v_data ? 'cards' then null
             else (select coalesce(jsonb_object_agg(c.uid, c.card), '{}'::jsonb) from public.save_cards c where c.user_id = p_user) end);
end $$;
revoke all on function public.save_lock(uuid, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.save_lock(uuid, timestamptz, timestamptz) to service_role;

-- the save written without its cards, and the cards that changed (put: new or changed, drop: gone; fresh: all
-- the player's rows made anew), together, the lock freed: the new rev. p_owed: what the Market kept for the player
-- and this save now holds, marked given in the same step (so it can never be given twice).
drop function if exists public.save_write(uuid, jsonb, bigint, jsonb, text[], boolean);
create or replace function public.save_write(p_user uuid, p_data jsonb, p_rev bigint, p_put jsonb, p_drop text[], p_fresh boolean, p_owed bigint[] default null) returns bigint
language plpgsql security definer set search_path = public as $$
begin
    -- (the move does not wait for the disk to confirm the write: see play_begin)
    perform set_config('synchronous_commit', 'off', true);
    if p_data ? 'cards' then raise exception 'save_write: the save is written without its cards'; end if;
    -- only over the save the request read (rev): one that took longer than its lock may find that another request
    -- took the lock and wrote the save meanwhile. Its write would undo that one's, so it is refused.
    perform 1 from public.saves where user_id = p_user and rev = p_rev for update;
    if not found then raise exception 'save_write: the save was written meanwhile'; end if;
    if p_fresh then
        delete from public.save_cards where user_id = p_user;
    elsif coalesce(array_length(p_drop, 1), 0) > 0 then
        delete from public.save_cards where user_id = p_user and uid = any(p_drop);
    end if;
    insert into public.save_cards (user_id, uid, card)
        select p_user, e.key, e.value from jsonb_each(coalesce(p_put, '{}'::jsonb)) as e
        on conflict (user_id, uid) do update set card = excluded.card;
    update public.saves set data = p_data, rev = p_rev + 1, lock_until = null where user_id = p_user and rev = p_rev;
    if not found then raise exception 'save_write: no save'; end if;
    if coalesce(array_length(p_owed, 1), 0) > 0 then
        update public.market_owed set state = 'given' where player = p_user and id = any(p_owed);
    end if;
    return p_rev + 1;
end $$;
revoke all on function public.save_write(uuid, jsonb, bigint, jsonb, text[], boolean, bigint[]) from public, anon, authenticated;
grant execute on function public.save_write(uuid, jsonb, bigint, jsonb, text[], boolean, bigint[]) to service_role;

-- ---------------------------------------------------------------- the outpost: players see each other
-- The game has one live channel, "outpost" (Supabase Realtime). It is private: only signed-in players
-- may listen to it and speak on it (a guest is signed in too), and these two rules open no other
-- channel. Nothing said there is stored, and nothing said there can change a save: it only tells the
-- other browsers where to draw a player's character (js/ui/lobby.js).
--
-- Row level security is already on for realtime.messages; these rules are all that is needed. To
-- keep the project to this one channel, also switch off "Allow public access" under Realtime >
-- Settings in the dashboard.
drop policy if exists "outpost: listen" on realtime.messages;
create policy "outpost: listen" on realtime.messages for select to authenticated
    using ((select realtime.topic()) = 'outpost' and realtime.messages.extension in ('broadcast', 'presence'));
drop policy if exists "outpost: speak" on realtime.messages;
create policy "outpost: speak" on realtime.messages for insert to authenticated
    with check ((select realtime.topic()) = 'outpost' and realtime.messages.extension in ('broadcast', 'presence'));

-- ---------------------------------------------------------------- the Forest (version 0.22.0)
-- Wild creatures stand in numbered spots that every player shares (js/game/forest.js). forest_spots
-- keeps, for each spot that was ever fought, `gen`: how many times (the creature that stands there comes
-- from the spot and gen), and when it was last fought; a new creature stands there respawn_ms later.
-- forest_joins: who joined which attempt on a boss, with the creature they brought, as the server
-- worked it out from their save. Only the server reads and writes both; the browsers learn of them
-- through the "play" function.
create table if not exists public.forest_spots (
    spot    int primary key,
    gen     int not null default 0,
    gone_at timestamptz
);
create table if not exists public.forest_joins (
    boss      text not null,
    attempt   int not null,
    user_id   uuid not null references auth.users (id) on delete cascade,
    name      text not null,
    unit      jsonb not null,
    joined_at timestamptz not null,
    primary key (boss, attempt, user_id)
);
alter table public.forest_spots enable row level security;
alter table public.forest_joins enable row level security;
revoke all on public.forest_spots, public.forest_joins from anon, authenticated;
grant select, insert, update, delete on public.forest_spots, public.forest_joins to service_role;

-- Takes the creature of a spot for one player: only if it is still the creature they saw (gen) and it
-- stands there now. Two players asking at once: one gets true, the other false.
create or replace function public.forest_take(p_spot int, p_gen int, p_now timestamptz, p_respawn_ms int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
    if p_spot < 0 or p_spot > 999 or p_gen < 0 then
        raise exception 'forest_take: no such spot';
    end if;
    insert into public.forest_spots (spot) values (p_spot) on conflict (spot) do nothing;
    update public.forest_spots set gen = gen + 1, gone_at = p_now
        where spot = p_spot and gen = p_gen
          and (gone_at is null or gone_at + make_interval(secs => p_respawn_ms / 1000.0) <= p_now);
    return found;
end $$;
revoke all on function public.forest_take(int, int, timestamptz, int) from public, anon, authenticated;
grant execute on function public.forest_take(int, int, timestamptz, int) to service_role;

-- Puts a player into an attempt on a boss: only while it has room and has not started (a full party,
-- or wait_ms after the second joined, starts it). Joining one already joined is fine. One at a time
-- per boss, so a party never grows past its size.
create or replace function public.forest_join(p_boss text, p_attempt int, p_owner uuid, p_name text, p_unit jsonb, p_now timestamptz, p_party int, p_wait_ms int) returns boolean
language plpgsql security definer set search_path = public as $$
declare
    members int;
    second  timestamptz;
begin
    if p_boss !~ '^b?[0-9]{1,9}$' or p_attempt < 0 or p_attempt > 9999 then
        raise exception 'forest_join: no such boss';
    end if;
    perform pg_advisory_xact_lock(hashtext('forest:' || p_boss));
    delete from public.forest_joins where joined_at < p_now - interval '2 days';
    if exists (select 1 from public.forest_joins where boss = p_boss and attempt = p_attempt and user_id = p_owner) then
        return true;
    end if;
    select count(*) into members from public.forest_joins where boss = p_boss and attempt = p_attempt;
    if members >= p_party then
        return false;
    end if;
    select joined_at into second from public.forest_joins where boss = p_boss and attempt = p_attempt
        order by joined_at, user_id offset 1 limit 1;
    if second is not null and second + make_interval(secs => p_wait_ms / 1000.0) <= p_now then
        return false;
    end if;
    insert into public.forest_joins (boss, attempt, user_id, name, unit, joined_at)
        values (p_boss, p_attempt, p_owner, left(p_name, 20), p_unit, p_now);
    return true;
end $$;
revoke all on function public.forest_join(text, int, uuid, text, jsonb, timestamptz, int, int) from public, anon, authenticated;
grant execute on function public.forest_join(text, int, uuid, text, jsonb, timestamptz, int, int) to service_role;

-- The Forest's boss: one record of the last to come out (n: its number, start_at: when it came,
-- cut_ms: how much Forest wins took off the wait for the next since). forest_boss_turn brings out the
-- next when it is due, as js/game/forest.js's bossTurn does: p_gap_ms after the last went, less what was
-- cut, p_min_gap_ms at least; at the time it was due, or now when nobody looked for all of p_ms.
create table if not exists public.forest_boss (
    id       int primary key default 1 check (id = 1),
    n        int not null,
    start_at timestamptz not null,
    cut_ms   bigint not null default 0
);
alter table public.forest_boss enable row level security;
revoke all on public.forest_boss from anon, authenticated;
grant select, insert, update, delete on public.forest_boss to service_role;

create or replace function public.forest_boss_turn(p_now timestamptz, p_ms int, p_gap_ms int, p_min_gap_ms int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    r   public.forest_boss;
    due timestamptz;
begin
    insert into public.forest_boss (id, n, start_at, cut_ms)
        values (1, 0, p_now - make_interval(secs => (p_ms + p_gap_ms) / 1000.0), 0)
        on conflict (id) do nothing;
    select * into r from public.forest_boss where id = 1 for update;
    due := r.start_at + make_interval(secs => (p_ms + greatest(p_min_gap_ms, p_gap_ms - r.cut_ms)) / 1000.0);
    if p_now >= due then
        r.n := r.n + 1;
        r.start_at := case when p_now < due + make_interval(secs => p_ms / 1000.0) then due else p_now end;
        r.cut_ms := 0;
        update public.forest_boss set n = r.n, start_at = r.start_at, cut_ms = 0 where id = 1;
    end if;
    return jsonb_build_object('n', r.n, 'start', floor(extract(epoch from r.start_at) * 1000)::bigint, 'cut', r.cut_ms);
end $$;
revoke all on function public.forest_boss_turn(timestamptz, int, int, int) from public, anon, authenticated;
grant execute on function public.forest_boss_turn(timestamptz, int, int, int) to service_role;

-- A Forest win: the next boss comes p_ms sooner.
create or replace function public.forest_boss_cut(p_ms int) returns void
language sql security definer set search_path = public as $$
    update public.forest_boss set cut_ms = cut_ms + greatest(0, least(p_ms, 600000)) where id = 1;
$$;
revoke all on function public.forest_boss_cut(int) from public, anon, authenticated;
grant execute on function public.forest_boss_cut(int) to service_role;

-- The gifts of an event lie in slots that every player shares (js/game/event.js). gift_spots keeps, for
-- each slot that was ever taken, how often (gen: the gift in it comes from the event, the slot and gen)
-- and when; another gift lies there respawn_ms later. A slot is named '<event>/<scene>.<slot>', e.g.
-- 'winter-2026/plaza.2', so each event starts afresh. Only the server reads and writes it.
create table if not exists public.gift_spots (
    slot    text primary key check (slot ~ '^[a-z]+-[0-9]{4}/[a-z]+\.[0-9]{1,3}$'),
    gen     int not null default 0,
    gone_at timestamptz
);
alter table public.gift_spots enable row level security;
revoke all on public.gift_spots from anon, authenticated;
grant select, insert, update, delete on public.gift_spots to service_role;

-- Takes the gift of a slot for one player: only if it is still the gift they saw (gen) and it lies
-- there now. Two players asking at once: one gets true, the other false.
create or replace function public.gift_take(p_slot text, p_gen int, p_now timestamptz, p_respawn_ms int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
    if p_gen < 0 then
        raise exception 'gift_take: no such gift';
    end if;
    insert into public.gift_spots (slot) values (p_slot) on conflict (slot) do nothing;
    update public.gift_spots set gen = gen + 1, gone_at = p_now
        where slot = p_slot and gen = p_gen
          and (gone_at is null or gone_at + make_interval(secs => p_respawn_ms / 1000.0) <= p_now);
    return found;
end $$;
revoke all on function public.gift_take(text, int, timestamptz, int) from public, anon, authenticated;
grant execute on function public.gift_take(text, int, timestamptz, int) to service_role;

-- Foraging (js/game/forage.js): the sparkling trees, bushes and stones, shared by every player like the
-- gifts. One row for each slot ever shaken, '<scene>.<kind>.<slot>': how often (gen) and when last.
create table if not exists public.shake_spots (
    spot    text primary key check (spot ~ '^[a-z]+\.(tree|bush|rock|firefly)\.[0-9]{1,3}$'),
    gen     int not null default 0,
    gone_at timestamptz
);
-- (later: the night's fireflies are shaken things too, js/game/forage.js NIGHT_KINDS: the check of a table made before
-- is swapped)
alter table public.shake_spots drop constraint if exists shake_spots_spot_check;
alter table public.shake_spots add constraint shake_spots_spot_check check (spot ~ '^[a-z]+\.(tree|bush|rock|firefly)\.[0-9]{1,3}$');
alter table public.shake_spots enable row level security;
revoke all on public.shake_spots from anon, authenticated;
grant select, insert, update, delete on public.shake_spots to service_role;

-- Who is online: when each player's page last asked the "play" function (about once a minute). The
-- sparkles regrow sooner the more players were seen lately (T.forage.onlineMs, respawnFor).
create table if not exists public.players_seen (
    user_id uuid primary key references auth.users (id) on delete cascade,
    seen_at timestamptz not null
);
alter table public.players_seen enable row level security;
revoke all on public.players_seen from anon, authenticated;
grant select, insert, update, delete on public.players_seen to service_role;

-- Shakes a slot for one player: only if it is still the sparkle they saw (gen) and it is there now.
-- Two players asking at once: one gets true, the other false.
create or replace function public.shake_take(p_spot text, p_gen int, p_now timestamptz, p_respawn_ms int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
    if p_gen < 0 then
        raise exception 'shake_take: no such sparkle';
    end if;
    insert into public.shake_spots (spot) values (p_spot) on conflict (spot) do nothing;
    update public.shake_spots set gen = gen + 1, gone_at = p_now
        where spot = p_spot and gen = p_gen
          and (gone_at is null or gone_at + make_interval(secs => p_respawn_ms / 1000.0) <= p_now);
    return found;
end $$;
revoke all on function public.shake_take(text, int, timestamptz, int) from public, anon, authenticated;
grant execute on function public.shake_take(text, int, timestamptz, int) to service_role;

-- ---------------------------------------------------------------- the fishing leaderboard
-- One row a player signed in with a confirmed email (guests are never written here), kept by the
-- "play" function: the best catch (best: since 0.32, the weight of the day's heaviest fish in grams;
-- before, the order of its rarity) and that fish, the fish caught in all, the fishing mastery XP.
-- Players never read it themselves. (best_n is no longer used: 0.)
create table if not exists public.fish_board (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    name       text not null check (char_length(name) <= 40),
    best       int not null,
    best_fish  text,
    fish       int not null,
    xp         bigint not null,
    updated_at timestamptz not null default now()
);
-- (0.25: how many fish of its best catch's rarity: the Best catch tab's second order)
alter table public.fish_board add column if not exists best_n int not null default 0;
-- (0.28: the board starts anew each day (UTC): a row is a player's numbers of its `day` only)
alter table public.fish_board add column if not exists day text not null default '';
-- (0.47.9: the numbers of all time too, e_*: the heaviest fish ever and that fish, the fish got in all, the fishing
-- XP in all; e_fish 0: none yet. A row stays while there are any: on a day with no fish its `fish` is 0)
alter table public.fish_board add column if not exists e_best int not null default -1;
alter table public.fish_board add column if not exists e_best_fish text;
alter table public.fish_board add column if not exists e_fish int not null default 0;
alter table public.fish_board add column if not exists e_xp bigint not null default 0;
alter table public.fish_board enable row level security;
revoke all on public.fish_board from anon, authenticated;
grant select, insert, update, delete on public.fish_board to service_role;
-- (0.48.64, once) Each fishing level takes 4 times the XP (B35) and every save's fishing XP is multiplied by 4 as it
-- loads (save v26): the board's XP, the day's and of all time, is multiplied by 4 the same way, so the Level tab keeps
-- its order and levels before players come back. once_done notes it, so that running this file again multiplies nothing twice.
create table if not exists public.once_done (
    what text primary key,
    at   timestamptz not null default now()
);
alter table public.once_done enable row level security;
revoke all on public.once_done from anon, authenticated;
grant select, insert, update, delete on public.once_done to service_role;
with m as (insert into public.once_done (what) values ('fish_xp_x4') on conflict do nothing returning what)
update public.fish_board set xp = xp * 4, e_xp = e_xp * 4 where exists (select 1 from m);

-- Who was first on each tab when a day began (decided by that day's first look), for their prize.
create table if not exists public.fish_prize_days (day text primary key check (day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'));
create table if not exists public.fish_prizes (
    day     text not null references public.fish_prize_days (day) on delete cascade,
    board   text not null check (board in ('best', 'most', 'mastery')),
    user_id uuid not null references auth.users (id) on delete cascade,
    primary key (day, board, user_id)
);
-- (0.25: rows even when the day began share the prize: one row each. Before, one row a tab.)
alter table public.fish_prizes drop constraint if exists fish_prizes_pkey;
alter table public.fish_prizes add primary key (day, board, user_id);
-- (0.42.4: the first three of each tab get a prize: their place)
alter table public.fish_prizes add column if not exists place int not null default 1;
alter table public.fish_prize_days enable row level security;
alter table public.fish_prizes enable row level security;
revoke all on public.fish_prize_days, public.fish_prizes from anon, authenticated;
grant select, insert, update, delete on public.fish_prize_days, public.fish_prizes to service_role;

-- One set of tabs: of the day p_day, or of all time (p_ever). The first p_n rows of each tab ({ name, best,
-- bestFish, bestN, fish, xp, me, k }: k its place, rows even sharing one), and where p_user stands on each (null:
-- not on it). (The orders are js/game/fishing.js BOARDS.)
create or replace function public.fish_tabs(p_user uuid, p_n int, p_day text, p_ever boolean) returns jsonb
language sql stable security definer set search_path = public as $$
    with b as (
        select user_id, name,
               case when p_ever then e_best else best end as best,
               case when p_ever then e_best_fish else best_fish end as best_fish,
               case when p_ever then 0 else best_n end as best_n,
               case when p_ever then e_fish else fish end as fish,
               case when p_ever then e_xp else xp end as xp
        from public.fish_board
        where case when p_ever then e_fish > 0 else day = p_day and fish > 0 end
    ), r as (
        select user_id, name, best, best_fish, best_n, fish, xp,
               row_number() over (order by best desc, best_n desc, user_id) as n_best,
               row_number() over (order by fish desc, best desc, best_n desc, user_id) as n_most,
               row_number() over (order by xp desc, user_id) as n_mastery,
               rank() over (order by best desc, best_n desc) as k_best,
               rank() over (order by fish desc, best desc, best_n desc) as k_most,
               rank() over (order by xp desc) as k_mastery
        from b
    ), j as (
        select *, jsonb_build_object('name', name, 'best', best, 'bestFish', best_fish, 'bestN', best_n, 'fish', fish, 'xp', xp, 'me', user_id = p_user) as o from r
    )
    select jsonb_build_object(
        'best', coalesce((select jsonb_agg(o || jsonb_build_object('k', k_best) order by n_best) from j where n_best <= p_n), '[]'::jsonb),
        'most', coalesce((select jsonb_agg(o || jsonb_build_object('k', k_most) order by n_most) from j where n_most <= p_n), '[]'::jsonb),
        'mastery', coalesce((select jsonb_agg(o || jsonb_build_object('k', k_mastery) order by n_mastery) from j where n_mastery <= p_n), '[]'::jsonb),
        'mine', coalesce((select jsonb_build_object('best', k_best, 'most', k_most, 'mastery', k_mastery) from r where user_id = p_user),
                         '{"best": null, "most": null, "mastery": null}'::jsonb));
$$;
revoke all on function public.fish_tabs(uuid, int, text, boolean) from public, anon, authenticated;
grant execute on function public.fish_tabs(uuid, int, text, boolean) to service_role;

-- The day's tabs (as before 0.47.9, for a page of then), and `ever`: those of all time.
drop function if exists public.fish_board_top(uuid, int);
create or replace function public.fish_board_top(p_user uuid, p_n int, p_day text) returns jsonb
language sql stable security definer set search_path = public as $$
    select public.fish_tabs(p_user, p_n, p_day, false) || jsonb_build_object('ever', public.fish_tabs(p_user, p_n, p_day, true));
$$;
revoke all on function public.fish_board_top(uuid, int, text) from public, anon, authenticated;
grant execute on function public.fish_board_top(uuid, int, text) to service_role;

-- A day's first call decides who was first on each tab of the day before; every call gives p_user's
-- prizes of the last 30 days ([{ day, board }]; the save keeps which it was paid already).
-- (0.47.30: how many were on the tab that day: a quiet day pays smaller prizes, js/game/prizes.js)
alter table public.fish_prizes add column if not exists players int;
create or replace function public.fish_prizes_due(p_user uuid, p_day text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_before text;
begin
    insert into public.fish_prize_days (day) values (p_day) on conflict (day) do nothing;
    if found then
        -- the day decided: the last one before p_day that had players (a day nobody played skipped, so its day
        -- before still gets its prizes), and never one an earlier day already decided
        select max(b.day) into v_before from public.fish_board b
            where b.fish > 0 and b.day < p_day and b.day >= coalesce((select max(d.day) from public.fish_prize_days d where d.day < p_day), '');
        insert into public.fish_prizes (day, board, user_id, place, players)
            -- (the first three of each tab: rows even share a place)
            select p_day, 'best', user_id, k, n from (select user_id, rank() over (order by best desc, best_n desc) as k, count(*) over () as n
                from public.fish_board where day = v_before and fish > 0) x where k <= 3
            union all
            select p_day, 'most', user_id, k, n from (select user_id, rank() over (order by fish desc, best desc, best_n desc) as k, count(*) over () as n
                from public.fish_board where day = v_before and fish > 0) x where k <= 3
            union all
            select p_day, 'mastery', user_id, k, n from (select user_id, rank() over (order by xp desc) as k, count(*) over () as n
                from public.fish_board where day = v_before and fish > 0) x where k <= 3;
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('day', day, 'board', board, 'place', place, 'of', players)) from public.fish_prizes
        where user_id = p_user and day <= p_day and day >= to_char(p_day::date - 30, 'YYYY-MM-DD')), '[]'::jsonb);
end $$;
revoke all on function public.fish_prizes_due(uuid, text) from public, anon, authenticated;
grant execute on function public.fish_prizes_due(uuid, text) to service_role;

-- 0.26: treasures fished up at the Lake, told to every player for a day: who, which, its number.
-- Written and read only by the "play" function.
create table if not exists public.treasure_finds (
    id      bigserial primary key,
    user_id uuid not null references auth.users (id) on delete cascade,
    name    text not null check (char_length(name) <= 40),
    card    text not null check (char_length(card) <= 40),
    n       int not null,
    at      timestamptz not null default now()
);
create index if not exists treasure_finds_at on public.treasure_finds (at desc);
alter table public.treasure_finds enable row level security;
revoke all on public.treasure_finds from anon, authenticated;
grant select, insert, update, delete on public.treasure_finds to service_role;
grant usage, select on sequence public.treasure_finds_id_seq to service_role;


-- The casino's leaderboard (upstairs). Written and read only by the "play" function.
-- One row a player: `day` (UTC) and that day's numbers (d_*: null when nothing was bet that day), and the
-- numbers of all time (e_*): chips bet, chips won less bet (net), the most one round won over its bet, at which game.
create table if not exists public.casino_board (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    name       text not null check (char_length(name) <= 40),
    day        text not null default '',
    d_bet      bigint,
    d_net      bigint,
    d_win      bigint,
    d_game     text,
    e_bet      bigint not null default 0,
    e_net      bigint not null default 0,
    e_win      bigint not null default 0,
    e_game     text,
    updated_at timestamptz not null default now()
);
alter table public.casino_board enable row level security;
revoke all on public.casino_board from anon, authenticated;
grant select, insert, update, delete on public.casino_board to service_role;

-- The first three on each tab when a day began (decided by that day's first look), for their prizes.
create table if not exists public.casino_prize_days (day text primary key check (day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'));
create table if not exists public.casino_prizes (
    day     text not null references public.casino_prize_days (day) on delete cascade,
    board   text not null check (board in ('win', 'net', 'bet')),
    user_id uuid not null references auth.users (id) on delete cascade,
    place   int not null check (place between 1 and 3),
    primary key (day, board, user_id)
);
alter table public.casino_prize_days enable row level security;
alter table public.casino_prizes enable row level security;
revoke all on public.casino_prize_days, public.casino_prizes from anon, authenticated;
grant select, insert, update, delete on public.casino_prize_days, public.casino_prizes to service_role;

-- One set of tabs: of the day p_day, or of all time (p_ever). The first p_n rows of each tab ({ name, bet,
-- net, win, game, me, k }: k its place, rows even sharing one), and where p_user stands on each.
-- (The orders are js/game/casino.js CASINO_BOARDS.)
create or replace function public.casino_tabs(p_user uuid, p_n int, p_day text, p_ever boolean) returns jsonb
language sql stable security definer set search_path = public as $$
    with b as (
        select user_id, name,
               case when p_ever then e_bet else d_bet end as bet,
               case when p_ever then e_net else d_net end as net,
               case when p_ever then e_win else d_win end as win,
               case when p_ever then e_game else d_game end as game
        from public.casino_board
        where case when p_ever then e_bet > 0 else day = p_day and coalesce(d_bet, 0) > 0 end
    ), r as (
        select *,
               row_number() over (order by win desc, user_id) as n_win,
               row_number() over (order by net desc, bet desc, user_id) as n_net,
               row_number() over (order by bet desc, user_id) as n_bet,
               rank() over (order by win desc) as k_win,
               rank() over (order by net desc, bet desc) as k_net,
               rank() over (order by bet desc) as k_bet
        from b
    ), j as (
        select *, jsonb_build_object('name', name, 'bet', bet, 'net', net, 'win', win, 'game', game, 'me', user_id = p_user) as o from r
    )
    select jsonb_build_object(
        'win', coalesce((select jsonb_agg(o || jsonb_build_object('k', k_win) order by n_win) from j where n_win <= p_n), '[]'::jsonb),
        'net', coalesce((select jsonb_agg(o || jsonb_build_object('k', k_net) order by n_net) from j where n_net <= p_n), '[]'::jsonb),
        'bet', coalesce((select jsonb_agg(o || jsonb_build_object('k', k_bet) order by n_bet) from j where n_bet <= p_n), '[]'::jsonb),
        'mine', coalesce((select jsonb_build_object('win', k_win, 'net', k_net, 'bet', k_bet) from r where user_id = p_user),
                         '{"win": null, "net": null, "bet": null}'::jsonb));
$$;
revoke all on function public.casino_tabs(uuid, int, text, boolean) from public, anon, authenticated;
grant execute on function public.casino_tabs(uuid, int, text, boolean) to service_role;

create or replace function public.casino_board_top(p_user uuid, p_n int, p_day text) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('day', public.casino_tabs(p_user, p_n, p_day, false), 'ever', public.casino_tabs(p_user, p_n, p_day, true));
$$;
revoke all on function public.casino_board_top(uuid, int, text) from public, anon, authenticated;
grant execute on function public.casino_board_top(uuid, int, text) to service_role;

-- A day's first call decides the first three on each tab of the day before (a win, or chips won, only above
-- nothing; rows even share a place); every call gives p_user's prizes of the last 30 days ([{ day, board, place }]).
alter table public.casino_prizes add column if not exists players int;     -- (0.47.30: how many were on the tab)
create or replace function public.casino_prizes_due(p_user uuid, p_day text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_before text;
begin
    insert into public.casino_prize_days (day) values (p_day) on conflict (day) do nothing;
    if found then
        -- the day decided: the last one before p_day that had players (a day nobody played skipped, so its day
        -- before still gets its prizes), and never one an earlier day already decided
        select max(b.day) into v_before from public.casino_board b
            where b.day < p_day and b.day >= coalesce((select max(d.day) from public.casino_prize_days d where d.day < p_day), '');
        insert into public.casino_prizes (day, board, user_id, place, players)
            select p_day, 'win', user_id, k, n from (select user_id, rank() over (order by d_win desc) as k, count(*) over () as n
                from public.casino_board where day = v_before and d_win > 0) x where k <= 3
            union all
            select p_day, 'net', user_id, k, n from (select user_id, rank() over (order by d_net desc, d_bet desc) as k, count(*) over () as n
                from public.casino_board where day = v_before and d_net > 0) x where k <= 3
            union all
            select p_day, 'bet', user_id, k, n from (select user_id, rank() over (order by d_bet desc) as k, count(*) over () as n
                from public.casino_board where day = v_before and d_bet > 0) x where k <= 3;
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('day', day, 'board', board, 'place', place, 'of', players)) from public.casino_prizes
        where user_id = p_user and day <= p_day and day >= to_char(p_day::date - 30, 'YYYY-MM-DD')), '[]'::jsonb);
end $$;
revoke all on function public.casino_prizes_due(uuid, text) from public, anon, authenticated;
grant execute on function public.casino_prizes_due(uuid, text) to service_role;


-- The Deep: the Cave's weekly season (js/game/deep.js). Written and read only by the "play" function.
-- One row a player: the week ('YYYY-MM-DD', its Monday) it was last written in, the deepest stage cleared that
-- week, and when (ms) it got there: who got there first is ahead.
create table if not exists public.deep_board (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    name       text not null check (char_length(name) <= 40),
    week       text not null check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
    stage      int not null check (stage >= 0),
    reached_ms bigint not null default 0,
    updated_at timestamptz not null default now()
);
-- (the all-time tab: the deepest stage of any week too, and when (ms). A row of before starts with its week's)
alter table public.deep_board add column if not exists e_stage int not null default 0 check (e_stage >= 0);
alter table public.deep_board add column if not exists e_ms bigint not null default 0;
update public.deep_board set e_stage = stage, e_ms = reached_ms where e_stage < stage;
alter table public.deep_board enable row level security;
revoke all on public.deep_board from anon, authenticated;
grant select, insert, update, delete on public.deep_board to service_role;

-- The first three of a week, decided by the next week's first look (`week`: that week; `won`: the week they were of).
create table if not exists public.deep_prize_weeks (week text primary key check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'), won text);
create table if not exists public.deep_prizes (
    week    text not null references public.deep_prize_weeks (week) on delete cascade,
    won     text not null,
    user_id uuid not null references auth.users (id) on delete cascade,
    place   int not null check (place between 1 and 3),
    players int,                       -- (how many were on the board that week: a quiet week pays smaller prizes)
    primary key (week, user_id)
);
alter table public.deep_prize_weeks enable row level security;
alter table public.deep_prizes enable row level security;
revoke all on public.deep_prize_weeks, public.deep_prizes from anon, authenticated;
grant select, insert, update, delete on public.deep_prize_weeks, public.deep_prizes to service_role;

-- The first p_n rows of the week p_week ({ name, stage, at, me, k }: k its place, rows even sharing one), and
-- where p_user stands (mine); `ever`: the same of all time ({ rows, mine }: the deepest stage of any week).
-- (The order is js/game/deep.js deepRanks.)
create or replace function public.deep_board_top(p_user uuid, p_n int, p_week text) returns jsonb
language sql stable security definer set search_path = public as $$
    with r as (
        select user_id, name, stage, reached_ms,
               row_number() over (order by stage desc, reached_ms, user_id) as n,
               rank() over (order by stage desc, reached_ms) as k
        from public.deep_board where week = p_week and stage > 0
    ), e as (
        select user_id, name, e_stage as stage, e_ms as reached_ms,
               row_number() over (order by e_stage desc, e_ms, user_id) as n,
               rank() over (order by e_stage desc, e_ms) as k
        from public.deep_board where e_stage > 0
    )
    select jsonb_build_object('week', p_week,
        'rows', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'stage', stage, 'at', reached_ms, 'me', user_id = p_user, 'k', k) order by n) from r where n <= p_n), '[]'::jsonb),
        'mine', (select k from r where user_id = p_user),
        'ever', jsonb_build_object(
            'rows', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'stage', stage, 'at', reached_ms, 'me', user_id = p_user, 'k', k) order by n) from e where n <= p_n), '[]'::jsonb),
            'mine', (select k from e where user_id = p_user)));
$$;
revoke all on function public.deep_board_top(uuid, int, text) from public, anon, authenticated;
grant execute on function public.deep_board_top(uuid, int, text) to service_role;

-- A week's first call decides the first three of the last week before it that had players (and that no earlier
-- week decided already); every call gives p_user's prizes of the last five weeks ([{ week: the week won, place }]).
create or replace function public.deep_prizes_due(p_user uuid, p_week text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_before text;
begin
    insert into public.deep_prize_weeks (week) values (p_week) on conflict (week) do nothing;
    if found then
        select max(b.week) into v_before from public.deep_board b
            where b.week < p_week and b.stage > 0 and b.week >= coalesce((select max(d.week) from public.deep_prize_weeks d where d.week < p_week), '');
        update public.deep_prize_weeks set won = v_before where week = p_week;
        if v_before is not null then
            insert into public.deep_prizes (week, won, user_id, place, players)
                select p_week, v_before, user_id, k, n from (select user_id, rank() over (order by stage desc, reached_ms) as k, count(*) over () as n
                    from public.deep_board where week = v_before and stage > 0) x where k <= 3;
        end if;
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('week', won, 'place', place, 'of', players)) from public.deep_prizes
        where user_id = p_user and week <= p_week and week >= to_char(p_week::date - 35, 'YYYY-MM-DD')), '[]'::jsonb);
end $$;
revoke all on function public.deep_prizes_due(uuid, text) from public, anon, authenticated;
grant execute on function public.deep_prizes_due(uuid, text) to service_role;


-- The museum's Hall of Firsts (js/game/museum.js): the first player of all to give each find (a fish, a stone, a
-- gem) to their museum. Written and read only by the "play" function; a find's first row is never replaced.
create table if not exists public.museum_firsts (
    find    text primary key check (char_length(find) <= 40),
    user_id uuid references auth.users (id) on delete set null,
    name    text not null check (char_length(name) <= 40),
    at_ms   bigint not null
);
alter table public.museum_firsts enable row level security;
revoke all on public.museum_firsts from anon, authenticated;
grant select, insert, update, delete on public.museum_firsts to service_role;

-- The Market in the Plaza (js/game/trade.js): the Auction House (numbered cards, each on its own: bought now,
-- or in an auction) and the Bazaar (materials and fish: an order book). Written and read only by the "play"
-- function. What reaches a player who was not there waits in market_owed until they come.

-- The key a card has in the ledger (public.cards card_id): its id, with its variation if it has one.
create or replace function public.market_count(c jsonb) returns text language sql immutable as $$
    select (c->>'id') || coalesce('__' || (c->>'m'), '');
$$;

-- A card up at the Auction House, kept whole (card) until it is bought, won, taken back or its time is up.
-- state: open; sold (bought now); won (an auction's, by its top bidder); back (its time up); cancelled.
-- An auction (auction) starts at price; bid and bidder are its top bid so far; prev the one before (to undo).
create table if not exists public.market_listings (
    id          bigserial primary key,
    seller      uuid not null references auth.users (id) on delete cascade,
    name        text not null check (char_length(name) <= 40),
    count       text not null,
    n           bigint not null,
    card        jsonb not null,
    card_id     text not null,
    kind        text not null,
    rarity      text not null,
    price       bigint not null check (price > 0),
    auction     boolean not null default false,
    bid         bigint not null default 0,
    bidder      uuid references auth.users (id) on delete set null,
    bidder_name text,
    bids        int not null default 0,
    prev        jsonb,
    listed_at   timestamptz not null default now(),
    ends_at     timestamptz not null,
    state       text not null default 'open' check (state in ('open', 'sold', 'won', 'back', 'cancelled')),
    buyer       uuid references auth.users (id) on delete set null,
    sold_at     timestamptz
);
create index if not exists market_open on public.market_listings (state, ends_at);

-- An order at the Bazaar: side buy (left_n more wanted at up to price each: its coins held) or sell (left_n
-- held, in cards, at price each). state: open; done (filled); cancelled.
create table if not exists public.market_orders (
    id      bigserial primary key,
    player  uuid not null references auth.users (id) on delete cascade,
    name    text not null check (char_length(name) <= 40),
    side    text not null check (side in ('buy', 'sell')),
    item    text not null,
    price   bigint not null check (price > 0),
    qty     int not null check (qty > 0),
    left_n  int not null check (left_n >= 0),
    cards   jsonb not null default '[]'::jsonb,
    state   text not null default 'open' check (state in ('open', 'done', 'cancelled')),
    at      timestamptz not null default now()
);
create index if not exists market_orders_book on public.market_orders (item, side, state, price);
create index if not exists market_orders_player on public.market_orders (player, state);

-- What is kept for a player until they come: coins (for what sold, a bid outdone), cards (bought, won, back).
-- what: sold, won, back, outbid, bzSold, bzBought. state: open; given (once their save holds it).
create table if not exists public.market_owed (
    id      bigserial primary key,
    player  uuid not null references auth.users (id) on delete cascade,
    coins   bigint not null default 0,
    cards   jsonb not null default '[]'::jsonb,
    what    text not null,
    item    text not null,
    n       bigint,
    count   int not null default 1,
    listing bigint,
    back    boolean not null default false,
    bid_of  bigint,
    state   text not null default 'open' check (state in ('open', 'given')),
    at      timestamptz not null default now()
);
create index if not exists market_owed_player on public.market_owed (player, state);

-- Every card sold (one row each), for the averages shown on the Market.
create table if not exists public.market_sales (
    id      bigserial primary key,
    item    text not null,
    price   bigint not null,
    at      timestamptz not null,
    listing bigint
);
create index if not exists market_sales_at on public.market_sales (at);

alter table public.market_listings enable row level security;
alter table public.market_orders enable row level security;
alter table public.market_owed enable row level security;
alter table public.market_sales enable row level security;
revoke all on public.market_listings, public.market_orders, public.market_owed, public.market_sales from anon, authenticated;
grant select, insert, update, delete on public.market_listings, public.market_orders, public.market_owed, public.market_sales to service_role;
grant usage, select on sequence public.market_listings_id_seq, public.market_orders_id_seq, public.market_owed_id_seq, public.market_sales_id_seq to service_role;

-- Buys a card now (not in an auction, not the buyer's own): sold, the buyer's in the ledger, its price owed
-- to its seller. Returns { id, card, price, seller }, or null when somebody got there first or its time is up.
create or replace function public.market_buy(p_id bigint, p_buyer uuid, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
begin
    update public.market_listings set state = 'sold', buyer = p_buyer, sold_at = p_now
        where id = p_id and state = 'open' and not auction and ends_at > p_now and seller <> p_buyer
        returning * into v;
    if not found then return null; end if;
    update public.cards set owner = p_buyer where card_id = v.count and n = v.n;
    insert into public.market_owed (player, coins, what, item, n, listing, at) values (v.seller, v.price, 'sold', v.card_id, v.n, v.id, p_now);
    insert into public.market_sales (item, price, at, listing) values (v.card_id, v.price, p_now, v.id);
    return jsonb_build_object('id', v.id, 'card', v.card, 'price', v.price, 'seller', v.seller);
end $$;

-- A buy whose buyer's save could not be written: the card is up again, and the seller's in the ledger.
-- (Only while its seller has not been paid. Once they took the coins the buy stands: the card is kept for its buyer
-- (what 'bought'), so that it is never up again for coins paid once already.)
create or replace function public.market_unbuy(p_id bigint, p_buyer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
    k int;
begin
    select * into v from public.market_listings where id = p_id and state = 'sold' and buyer = p_buyer for update;
    if not found then return; end if;
    delete from public.market_owed where listing = p_id and what = 'sold' and state = 'open';
    get diagnostics k = row_count;
    if k = 0 then
        insert into public.market_owed (player, cards, what, item, n, at) values (p_buyer, jsonb_build_array(v.card), 'bought', v.card_id, v.n, now());
        return;
    end if;
    update public.market_listings set state = 'open', buyer = null, sold_at = null where id = p_id;
    update public.cards set owner = v.seller where card_id = v.count and n = v.n;
    delete from public.market_sales where listing = p_id;
end $$;

-- A bid: the auction still on, not the seller's, not the top bidder's again, at least the least next bid (the
-- starting price, or the bid so far and p_pct % more, rounded up, at least 1). The bid before is owed back to
-- its bidder; one in the last p_late_ms gives everyone that long again. Returns { ends } or { why, least? }.
create or replace function public.market_bid(p_id bigint, p_user uuid, p_name text, p_amount bigint, p_now timestamptz, p_pct int, p_late_ms bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
    least_bid bigint;
    ends timestamptz;
begin
    select * into v from public.market_listings where id = p_id and state = 'open' and ends_at > p_now for update;
    if not found or not v.auction then return jsonb_build_object('why', 'That auction is over.'); end if;
    if v.seller = p_user then return jsonb_build_object('why', 'That auction is yours.'); end if;
    if v.bidder = p_user then return jsonb_build_object('why', 'You have the top bid already.'); end if;
    least_bid := case when v.bid = 0 then v.price else v.bid + greatest(1, ceil(v.bid * p_pct / 100.0)::bigint) end;
    if p_amount < least_bid then return jsonb_build_object('why', 'The least bid now is ' || least_bid || '.', 'least', least_bid); end if;
    if v.bidder is not null then
        insert into public.market_owed (player, coins, what, item, n, bid_of, at) values (v.bidder, v.bid, 'outbid', v.card_id, v.n, v.id, p_now);
    end if;
    ends := greatest(v.ends_at, p_now + p_late_ms * interval '1 millisecond');
    update public.market_listings set prev = jsonb_build_object('bid', v.bid, 'bidder', v.bidder, 'bidder_name', v.bidder_name, 'ends', v.ends_at),
        bid = p_amount, bidder = p_user, bidder_name = left(p_name, 40), bids = v.bids + 1, ends_at = ends where id = p_id;
    return jsonb_build_object('ends', floor(extract(epoch from ends) * 1000)::bigint);
end $$;

-- A bid whose bidder's save could not be written: as if it was never made.
-- (Outbid since: the coins owed back to that bid, never paid, are not given either. The bid before already given
-- back to its bidder: theirs is not the top bid again, the auction has none.)
create or replace function public.market_unbid(p_id bigint, p_user uuid, p_amount bigint) returns void
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
    k int := 1;
begin
    select * into v from public.market_listings where id = p_id and state = 'open' and bidder = p_user and bid = p_amount and prev is not null for update;
    if not found then
        delete from public.market_owed where id = (select id from public.market_owed where bid_of = p_id and player = p_user and what = 'outbid'
            and coins = p_amount and state = 'open' order by id desc limit 1);
        return;
    end if;
    if (v.prev->>'bidder') is not null then
        delete from public.market_owed where id = (select id from public.market_owed where bid_of = p_id and player = (v.prev->>'bidder')::uuid
            and coins = (v.prev->>'bid')::bigint and state = 'open' order by id desc limit 1);
        get diagnostics k = row_count;
    end if;
    if k = 0 then
        update public.market_listings set bid = 0, bidder = null, bidder_name = null,
            ends_at = (v.prev->>'ends')::timestamptz, bids = v.bids - 1, prev = null where id = p_id;
        return;
    end if;
    update public.market_listings set bid = (v.prev->>'bid')::bigint, bidder = (v.prev->>'bidder')::uuid, bidder_name = v.prev->>'bidder_name',
        ends_at = (v.prev->>'ends')::timestamptz, bids = v.bids - 1, prev = null where id = p_id;
end $$;

-- Every listing whose time is up (anybody's: whoever comes first settles them): an auction with a bid goes to
-- its top bidder, the bid owed to its seller; any other comes back to its seller. Returns how many.
create or replace function public.market_sweep(p_now timestamptz) returns int
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
    k int := 0;
begin
    -- (the Market switched off by the owner: its time stands, nothing is settled. switch_admin gives the listings
    -- the time back when it is on again)
    if exists (select 1 from public.switches where id = 'market' and off) then return 0; end if;
    for v in select * from public.market_listings where state = 'open' and ends_at <= p_now order by id limit 200 for update skip locked loop
        k := k + 1;
        if v.auction and v.bidder is not null then
            update public.market_listings set state = 'won', buyer = v.bidder, sold_at = p_now where id = v.id;
            update public.cards set owner = v.bidder where card_id = v.count and n = v.n;
            insert into public.market_owed (player, cards, what, item, n, bid_of, at) values (v.bidder, jsonb_build_array(v.card), 'won', v.card_id, v.n, v.id, p_now);
            insert into public.market_owed (player, coins, what, item, n, listing, at) values (v.seller, v.bid, 'sold', v.card_id, v.n, v.id, p_now);
            insert into public.market_sales (item, price, at, listing) values (v.card_id, v.bid, p_now, v.id);
        else
            update public.market_listings set state = 'back' where id = v.id;
            insert into public.market_owed (player, cards, what, item, n, listing, back, at) values (v.seller, jsonb_build_array(v.card), 'back', v.card_id, v.n, v.id, true, p_now);
        end if;
    end loop;
    return k;
end $$;

-- What each card sold for in the last day and the last week: { item: { d1, n1, d7, n7 } } (d: the average price,
-- n: how many sold).
create or replace function public.market_prices(p_now timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_object_agg(item, p), '{}'::jsonb) from (
        select item, jsonb_build_object(
            'd1', coalesce(round(avg(price) filter (where at > p_now - interval '1 day')), 0),
            'n1', count(*) filter (where at > p_now - interval '1 day'),
            'd7', round(avg(price)), 'n7', count(*)) as p
        from public.market_sales
        where at > p_now - interval '7 days'
        group by item) t;
$$;

-- A trade at the Bazaar on the card p_item (a fish or material, held as a count). Side buy: up to p_qty from
-- the cheapest sell offers (not the player's own) at up to p_price each, while p_budget lasts; side sell: p_qty
-- to the best buy orders at p_price each at least. The other side of each fill is owed to its player (coins to
-- a seller, the count to a buyer). What meets nothing waits as an order when p_rest. Returns
-- { id: the order kept or null, fills: [{ price }], left }.
create or replace function public.bazaar_trade(p_user uuid, p_name text, p_item text, p_side text, p_price bigint, p_qty int, p_cards jsonb, p_budget bigint, p_rest boolean, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
-- (fish and materials are counts since 0.43.0: an order holds how many are left (left_n), a fill moves one,
-- and no card or ledger row goes with it. p_cards is no longer read: kept so the call keeps its shape.)
declare
    o public.market_orders%rowtype;
    want int := p_qty;
    budget bigint := coalesce(p_budget, 9223372036854775807);
    fills jsonb := '[]'::jsonb;
    got int;
    new_id bigint := null;
begin
    if p_side not in ('buy', 'sell') then raise exception 'side'; end if;
    if want is null or want < 1 then raise exception 'bazaar_trade: how many'; end if;
    for o in select * from public.market_orders
        where state = 'open' and item = p_item and player <> p_user and side <> p_side
          and (case when p_side = 'buy' then price <= p_price else price >= p_price end)
        order by (case when p_side = 'buy' then price else -price end), id
        for update
    loop
        exit when want <= 0 or (p_side = 'buy' and budget < o.price);
        got := 0;
        while want > 0 and o.left_n > 0 and (p_side = 'sell' or budget >= o.price) loop
            fills := fills || jsonb_build_array(jsonb_build_object('price', o.price));
            if p_side = 'buy' then budget := budget - o.price; end if;
            insert into public.market_sales (item, price, at) values (p_item, o.price, p_now);
            o.left_n := o.left_n - 1;
            want := want - 1;
            got := got + 1;
        end loop;
        if got > 0 then
            update public.market_orders set left_n = o.left_n, state = case when o.left_n = 0 then 'done' else 'open' end where id = o.id;
            if p_side = 'buy' then
                insert into public.market_owed (player, coins, what, item, count, at) values (o.player, got * o.price, 'bzSold', p_item, got, p_now);
            else
                insert into public.market_owed (player, cards, what, item, count, at) values (o.player, '[]'::jsonb, 'bzBought', p_item, got, p_now);
            end if;
        end if;
    end loop;
    if p_rest and want > 0 then
        insert into public.market_orders (player, name, side, item, price, qty, left_n, cards, at)
            values (p_user, left(p_name, 40), p_side, p_item, p_price, want, want, '[]'::jsonb, p_now)
            returning id into new_id;
    end if;
    return jsonb_build_object('id', new_id, 'fills', fills, 'left', case when p_rest then want else 0 end);
end $$;

-- An order taken back by its player: what it still held ({ item, side, coins, count }), or null.
create or replace function public.bazaar_cancel(p_id bigint, p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    o public.market_orders%rowtype;
begin
    update public.market_orders set state = 'cancelled' where id = p_id and player = p_user and state = 'open' returning * into o;
    if not found then return null; end if;
    return jsonb_build_object('item', o.item, 'side', o.side, 'coins', case when o.side = 'buy' then o.price * o.left_n else 0 end,
        'count', case when o.side = 'sell' then o.left_n else 0 end);
end $$;

-- The book: for each card with orders, its sell offers (cheapest first) and buy orders (dearest first) as
-- [price, how many, how many orders], p_depth prices each side, and how many in all each side.
create or replace function public.bazaar_book(p_depth int) returns jsonb
language sql stable security definer set search_path = public as $$
    with lv as (
        select item, side, price, sum(left_n)::bigint as qty, count(*)::int as k
        from public.market_orders where state = 'open' and left_n > 0 group by item, side, price),
    ranked as (
        select *, row_number() over (partition by item, side order by (case when side = 'sell' then price else -price end)) as r from lv)
    select coalesce(jsonb_object_agg(i.item, jsonb_build_object(
        'sell', coalesce((select jsonb_agg(jsonb_build_array(price, qty, k) order by price) from ranked where item = i.item and side = 'sell' and r <= p_depth), '[]'::jsonb),
        'buy', coalesce((select jsonb_agg(jsonb_build_array(price, qty, k) order by price desc) from ranked where item = i.item and side = 'buy' and r <= p_depth), '[]'::jsonb),
        'sellN', coalesce((select sum(qty) from lv where item = i.item and side = 'sell'), 0),
        'buyN', coalesce((select sum(qty) from lv where item = i.item and side = 'buy'), 0))), '{}'::jsonb)
    from (select distinct item from lv) i;
$$;

revoke all on function public.market_buy(bigint, uuid, timestamptz), public.market_unbuy(bigint, uuid),
    public.market_bid(bigint, uuid, text, bigint, timestamptz, int, bigint), public.market_unbid(bigint, uuid, bigint),
    public.market_sweep(timestamptz), public.market_prices(timestamptz),
    public.bazaar_trade(uuid, text, text, text, bigint, int, jsonb, bigint, boolean, timestamptz), public.bazaar_cancel(bigint, uuid),
    public.bazaar_book(int) from public, anon, authenticated;
grant execute on function public.market_buy(bigint, uuid, timestamptz), public.market_unbuy(bigint, uuid),
    public.market_bid(bigint, uuid, text, bigint, timestamptz, int, bigint), public.market_unbid(bigint, uuid, bigint),
    public.market_sweep(timestamptz), public.market_prices(timestamptz),
    public.bazaar_trade(uuid, text, text, text, bigint, int, jsonb, bigint, boolean, timestamptz), public.bazaar_cancel(bigint, uuid),
    public.bazaar_book(int) to service_role;

-- A game started over leaves the Market. What its listings and bids bring later (a sale's coins, a card
-- come back, a bid outdone, an auction won) is marked given as it comes, so the new game gets none of it however
-- many there were: market_forgotten, one row a listing (bid: the old game's bid on it; null: its own listing).
create table if not exists public.market_forgotten (
    player  uuid not null references auth.users (id) on delete cascade,
    listing bigint not null,
    bid     bigint,
    primary key (player, listing)
);
alter table public.market_forgotten enable row level security;
revoke all on public.market_forgotten from anon, authenticated;
grant select, insert, update, delete on public.market_forgotten to service_role;

-- (a row owed to a game started over, by one of its listings or its bids: given to nobody. A later bid of the new
-- game on the same auction is its own: a bid outdone or won by another amount than the old game's.)
create or replace function public.market_owed_forget() returns trigger
language plpgsql security definer set search_path = public as $$
begin
    if coalesce(new.listing, new.bid_of) is not null and exists (select 1 from public.market_forgotten f
        where f.player = new.player and f.listing = coalesce(new.listing, new.bid_of)
          and (f.bid is null or (new.what = 'outbid' and new.coins = f.bid)
               or (new.what = 'won' and f.bid = (select l.bid from public.market_listings l where l.id = new.bid_of)))) then
        new.state := 'given';
    end if;
    return new;
end $$;
drop trigger if exists market_owed_forget on public.market_owed;
create trigger market_owed_forget before insert on public.market_owed for each row execute function public.market_owed_forget();

-- Starting over: every Bazaar order of the player off the book (nothing given back, however many: no page of
-- 1,000 rows), and their listings (they stay up for others) and the auctions they lead remembered in
-- market_forgotten. Returns { ok: true }.
create or replace function public.market_forget(p_user uuid) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    update public.market_orders set state = 'cancelled' where player = p_user and state = 'open';
    insert into public.market_forgotten (player, listing, bid)
        select p_user, id, null from public.market_listings where seller = p_user and state = 'open'
        on conflict (player, listing) do update set bid = null;
    insert into public.market_forgotten (player, listing, bid)
        select p_user, id, bid from public.market_listings where bidder = p_user and auction and state = 'open'
        on conflict (player, listing) do update set bid = excluded.bid;
    return jsonb_build_object('ok', true);
end $$;
revoke all on function public.market_forget(uuid), public.market_owed_forget() from public, anon, authenticated;
grant execute on function public.market_forget(uuid) to service_role;
-- ---------------------------------------------------------------- the River's fisher otters (0.34)
-- One row a player with a fisher otter at work, kept by the "play" function: everybody at the River sees
-- it fishing (offline players' too) until its basket is full (full_at), and a while after, by the basket.
create table if not exists public.river_otters (
    user_id uuid primary key references auth.users (id) on delete cascade,
    name    text not null check (char_length(name) <= 40),
    rarity  text not null check (char_length(rarity) <= 20),
    skin    text not null check (char_length(skin) <= 20),
    since   timestamptz not null,
    full_at timestamptz not null
);
create index if not exists river_otters_full_at on public.river_otters (full_at);
alter table public.river_otters enable row level security;
revoke all on public.river_otters from anon, authenticated;
grant select, insert, update, delete on public.river_otters to service_role;

-- ---------------------------------------------------------------- a move's start, in one call
-- What every move needs before the rules run, in one trip from the function instead of three: the save
-- locked with its cards (save_lock), the Market's listings whose time is up settled (market_sweep), and what
-- the Market keeps for this player (`owed`: null when that part failed; the game goes on without it).
-- Null when another request holds the save (or there is none yet).
-- Neither this nor save_write waits for the disk to confirm what it wrote (synchronous_commit off, for these two
-- only): the disk at times takes seconds to, and a move waited that long. The write is kept all the same; only if
-- the database server itself crashed could the last fraction of a second of moves be lost (never half of one,
-- and never a card number given twice: mint_cards, the same, comes before the write that uses its numbers).
create or replace function public.play_begin(p_user uuid, p_now timestamptz, p_until timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v      jsonb;
    v_owed jsonb;
begin
    perform set_config('synchronous_commit', 'off', true);
    v := public.save_lock(p_user, p_now, p_until);
    if v is null then return null; end if;
    begin
        perform public.market_sweep(p_now);
        select coalesce(jsonb_agg(to_jsonb(o) order by o.id), '[]'::jsonb) into v_owed
            from (select id, coins, cards, what, item, n, count, listing, back, bid_of from public.market_owed
                  where player = p_user and state = 'open' order by id limit 200) o;
    exception when others then
        v_owed := null;
    end;
    return v || jsonb_build_object('owed', v_owed);
end $$;
revoke all on function public.play_begin(uuid, timestamptz, timestamptz) from public, anon, authenticated;
grant execute on function public.play_begin(uuid, timestamptz, timestamptz) to service_role;

-- ---------------------------------------------------------------- stats: what happened, by the day (the owner's page)
-- Counted by the "play" function after each request (server/record.js says what every key means), read only by the
-- "admin" function, for the game's owner (admin.html). No player can read any of it.
--   stats_days    the whole game's totals of a day, by key
--   stats_users   the same for one player (what they did that day; gone with their account)
--   stats_cards   how a card did in a day's fights of one kind (hand, farm, forest)
--   stats_stages  a player's tries at each stage of the Cave until they beat it
--   stats_hours   a few totals by the hour, and stats_hour_users who played in it: the last 3 days only (Today, by the hour)
create table if not exists public.stats_days (
    day date not null,
    k   text not null check (char_length(k) <= 80),
    v   bigint not null,
    primary key (day, k)
);
create table if not exists public.stats_users (
    day     date not null,
    user_id uuid not null references auth.users (id) on delete cascade,
    k       text not null check (char_length(k) <= 80),
    v       bigint not null,
    primary key (day, user_id, k)
);
create index if not exists stats_users_user on public.stats_users (user_id);
create table if not exists public.stats_cards (
    day   date not null,
    mode  text not null check (char_length(mode) <= 10),
    card  text not null check (char_length(card) <= 40),
    n     bigint not null default 0,
    w     bigint not null default 0,
    en    bigint not null default 0,
    ew    bigint not null default 0,
    ex    double precision not null default 0,
    dn    bigint not null default 0,
    dmg   bigint not null default 0,
    team  bigint not null default 0,
    taken bigint not null default 0,
    heal  bigint not null default 0,
    alive bigint not null default 0,
    primary key (day, mode, card)
);
create table if not exists public.stats_stages (
    user_id uuid not null references auth.users (id) on delete cascade,
    stage   int not null,
    tries   int not null default 0,
    won_at  timestamptz,
    primary key (user_id, stage)
);
create table if not exists public.stats_hours (
    hour timestamptz not null,
    k    text not null check (char_length(k) <= 20),
    v    bigint not null,
    primary key (hour, k)
);
create table if not exists public.stats_hour_users (
    hour    timestamptz not null,
    user_id uuid not null references auth.users (id) on delete cascade,
    primary key (hour, user_id)
);
alter table public.stats_days enable row level security;
alter table public.stats_users enable row level security;
alter table public.stats_cards enable row level security;
alter table public.stats_stages enable row level security;
alter table public.stats_hours enable row level security;
alter table public.stats_hour_users enable row level security;
revoke all on public.stats_days, public.stats_users, public.stats_cards, public.stats_stages, public.stats_hours, public.stats_hour_users from anon, authenticated;
grant select, insert, update, delete on public.stats_days, public.stats_users, public.stats_cards, public.stats_stages, public.stats_hours, public.stats_hour_users to service_role;

-- One request's counts added to the day's. (Rows are always taken in the same order, so two requests at once wait for
-- each other instead of blocking; and, as a move's write, it does not wait for the disk.)
create or replace function public.stats_add(p_user uuid, p_day date, p_all jsonb, p_me jsonb, p_cards jsonb, p_stages jsonb) returns void
language plpgsql security definer set search_path = public as $$
begin
    perform set_config('synchronous_commit', 'off', true);
    insert into public.stats_days as s (day, k, v)
        select p_day, e.key, e.value::text::numeric::bigint from jsonb_each(coalesce(p_all, '{}'::jsonb)) e order by e.key
        on conflict (day, k) do update set v = case when s.k like 'max.%' then greatest(s.v, excluded.v) else s.v + excluded.v end;
    insert into public.stats_users as s (day, user_id, k, v)
        select p_day, p_user, e.key, e.value::text::numeric::bigint from jsonb_each(coalesce(p_me, '{}'::jsonb)) e order by e.key
        on conflict (day, user_id, k) do update set v = case when s.k like 'max.%' then greatest(s.v, excluded.v) else s.v + excluded.v end;
    insert into public.stats_cards as s (day, mode, card, n, w, en, ew, ex, dn, dmg, team, taken, heal, alive)
        select p_day, split_part(e.key, '.', 1), split_part(e.key, '.', 2), c.n, c.w, c.en, c.ew, c.ex, c.dn, c.dmg, c.team, c.taken, c.heal, c.alive
            from jsonb_each(coalesce(p_cards, '{}'::jsonb)) e,
                 jsonb_to_record(e.value) as c(n bigint, w bigint, en bigint, ew bigint, ex double precision, dn bigint, dmg bigint, team bigint, taken bigint, heal bigint, alive bigint)
            order by split_part(e.key, '.', 1), split_part(e.key, '.', 2)
        on conflict (day, mode, card) do update set n = s.n + excluded.n, w = s.w + excluded.w, en = s.en + excluded.en, ew = s.ew + excluded.ew,
            ex = s.ex + excluded.ex, dn = s.dn + excluded.dn, dmg = s.dmg + excluded.dmg, team = s.team + excluded.team,
            taken = s.taken + excluded.taken, heal = s.heal + excluded.heal, alive = s.alive + excluded.alive;
    insert into public.stats_stages as s (user_id, stage, tries, won_at)
        select p_user, (e.value ->> 'stage')::int, count(*), case when bool_or((e.value ->> 'won')::boolean) then now() end
            from jsonb_array_elements(coalesce(p_stages, '[]'::jsonb)) e group by 2
        on conflict (user_id, stage) do update set tries = s.tries + excluded.tries, won_at = coalesce(s.won_at, excluded.won_at);
    -- by the hour: the totals the charts show (coin+ coin- gone in out pack- and four keys as they are), and who played
    insert into public.stats_hours as s (hour, k, v)
        select date_trunc('hour', now()), x.k, x.v from (
            select case when e.key like 'coin+.%' then 'coin+' when e.key like 'coin-.%' then 'coin-' when e.key like 'gone.%' then 'gone'
                        when e.key like 'in.%' then 'in' when e.key like 'out.%' then 'out' when e.key like 'pack-.%' then 'pack-'
                        when e.key in ('move.n', 'move.slow', 'error', 'refused') then e.key end k, sum(e.value::text::numeric)::bigint v
            from jsonb_each(coalesce(p_all, '{}'::jsonb)) e group by 1) x
        where x.k is not null order by x.k
        on conflict (hour, k) do update set v = s.v + excluded.v;
    if coalesce(p_me, '{}'::jsonb) <> '{}'::jsonb then
        insert into public.stats_hour_users (hour, user_id) values (date_trunc('hour', now()), p_user) on conflict do nothing;
    end if;
    delete from public.stats_hours where hour < now() - interval '3 days';
    delete from public.stats_hour_users where hour < now() - interval '3 days';
end $$;
revoke all on function public.stats_add(uuid, date, jsonb, jsonb, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.stats_add(uuid, date, jsonb, jsonb, jsonb, jsonb) to service_role;

-- Who may read the stats page. Nobody, until the game's owner puts their own account here, once, by running this
-- with the email they play with (it is not kept in this file):
--     insert into public.owners (user_id) select id from auth.users where email = 'YOUR EMAIL' on conflict do nothing;
create table if not exists public.owners (
    user_id uuid primary key references auth.users (id) on delete cascade
);
alter table public.owners enable row level security;
revoke all on public.owners from anon, authenticated;
grant select on public.owners to service_role;

-- Everything the stats page shows, for an owner (null for anybody else), read by the "admin" function. It writes
-- nothing. p_days: the last so many days, today with them (0: since the game began). p_skip: the cards that are only
-- counts now (fish and materials: their old numbers in the ledger are left out). Days are UTC. Times are in ms.
create or replace function public.stats_read(p_user uuid, p_days int, p_now timestamptz, p_skip text[]) returns jsonb
language plpgsql stable security definer set search_path = public as $$
declare
    d1   date := (p_now at time zone 'utc')::date;
    d0   date := case when p_days > 0 then d1 - (p_days - 1) else date '2000-01-01' end;
    was  date := case when p_days > 0 then d0 - p_days else d0 end;
    t0   timestamptz := d0::timestamp at time zone 'utc';
    tw   timestamptz := was::timestamp at time zone 'utc';
    out  jsonb;
begin
    if not exists (select 1 from public.owners where user_id = p_user) then return null; end if;
    out := jsonb_build_object('now', floor(extract(epoch from p_now) * 1000)::bigint, 'days', p_days, 'today', d1,
        'live', (select min(day) from public.stats_days));
    out := out || jsonb_build_object(
        'players', (select coalesce(jsonb_agg(jsonb_build_object('user', s.user_id, 'seed', s.data->'seed', 'profile', s.data->'profile', 'created', s.data->'createdAt',
                'coins', s.data->'coins', 'xp', s.data#>'{player,xp}', 'cleared', s.data#>'{progress,cleared}', 'fish', s.data#>'{fishing,xp}', 'v', s.data->'v', 'today', s.data#>'{fishing,today}', 'mine', s.data#>'{mining,xp}', 'mineCells', s.data#>'{mining,cells}', 'mineWork', (s.data#>'{mining}') - 'got' - 'found' - 'orders' - 'at',
                'counters', s.data->'counters', 'stacks', s.data->'stacks', 'squad', s.data->'squad', 'hat', s.data->'hat', 'closet', s.data->'closet',
                'index', (select coalesce(jsonb_object_agg(i.key, i.value->'n'), '{}'::jsonb) from jsonb_each(s.data->'index') i),
                'heavy', (select jsonb_build_array(i.key, i.value->'g') from jsonb_each(s.data->'index') i where (i.value->>'g') is not null order by (i.value->>'g')::numeric desc, i.key limit 1),
                'cards', case when s.data ? 'cards' then (select count(*) from jsonb_object_keys(s.data->'cards')) else (select count(*) from public.save_cards c where c.user_id = s.user_id) end,
                'seen', floor(extract(epoch from greatest(s.updated_at, p.seen_at)) * 1000)::bigint) order by s.user_id), '[]'::jsonb)
            from public.saves s left join public.players_seen p on p.user_id = s.user_id),
        'held', (select coalesce(jsonb_agg(jsonb_build_array(h.id, h.n, h.users, h.gold, h.rainbow) order by h.id), '[]'::jsonb) from (
            select split_part(split_part(u.uid, '#', 1), '__', 1) id, count(*) n, count(distinct u.user_id) users,
                count(*) filter (where u.uid like '%\_\_gold#%') gold, count(*) filter (where u.uid like '%\_\_rainbow#%') rainbow
            from (select user_id, uid from public.save_cards
                  union all select s.user_id, k.uid from public.saves s cross join lateral jsonb_object_keys(s.data->'cards') as k(uid) where s.data ? 'cards') u
            group by 1) h where not h.id = any(p_skip)),
        -- every card held, [user, uid, card as its row keeps it]: the "admin" function works out what each bag is worth
        -- in coins and sends only that
        'bags', (select coalesce(jsonb_agg(jsonb_build_array(u.user_id, u.uid, u.card)), '[]'::jsonb) from (
            select user_id, uid, card from public.save_cards
            union all select s.user_id, k.key, k.value from public.saves s cross join lateral jsonb_each(s.data->'cards') as k where s.data ? 'cards') u
            where not split_part(split_part(u.uid, '#', 1), '__', 1) = any(p_skip)));
    out := out || jsonb_build_object(
        -- the cards made (the ledger): by the day since the game began, and which in these days
        'made', (select coalesce(jsonb_agg(jsonb_build_array(m.day, m.n) order by m.day), '[]'::jsonb) from (
            select (created_at at time zone 'utc')::date as day, count(*) n from public.cards where not split_part(card_id, '__', 1) = any(p_skip) group by 1) m),
        'madeOf', (select coalesce(jsonb_object_agg(m.id, m.n), '{}'::jsonb) from (
            select split_part(card_id, '__', 1) id, count(*) n from public.cards where created_at >= t0 and not split_part(card_id, '__', 1) = any(p_skip) group by 1) m),
        -- what was counted (server/record.js): by the day since it began, and by key in these days
        'daily', (select coalesce(jsonb_agg(jsonb_build_array(x.day, x.coin_in, x.coin_out, x.gone, x.moves, x.slow, x.errors, x.refused, x.packs, x.st_in, x.st_out) order by x.day), '[]'::jsonb) from (
            select day, coalesce(sum(v) filter (where k like 'coin+.%'), 0) coin_in, coalesce(sum(v) filter (where k like 'coin-.%'), 0) coin_out,
                coalesce(sum(v) filter (where k like 'gone.%'), 0) gone, coalesce(sum(v) filter (where k = 'move.n'), 0) moves, coalesce(sum(v) filter (where k = 'move.slow'), 0) slow,
                coalesce(sum(v) filter (where k = 'error'), 0) errors, coalesce(sum(v) filter (where k = 'refused'), 0) refused, coalesce(sum(v) filter (where k like 'pack-.%'), 0) packs,
                coalesce(sum(v) filter (where k like 'in.%'), 0) st_in, coalesce(sum(v) filter (where k like 'out.%'), 0) st_out
            from public.stats_days group by day) x),
        -- the last 48 hours, by the hour (ms): the same totals as daily; who played; cards created; coins traded
        'hours', (select coalesce(jsonb_agg(jsonb_build_array(x.h, x.coin_in, x.coin_out, x.gone, x.moves, x.slow, x.errors, x.refused, x.packs, x.st_in, x.st_out) order by x.h), '[]'::jsonb) from (
            select floor(extract(epoch from hour) * 1000)::bigint h, coalesce(sum(v) filter (where k = 'coin+'), 0) coin_in, coalesce(sum(v) filter (where k = 'coin-'), 0) coin_out,
                coalesce(sum(v) filter (where k = 'gone'), 0) gone, coalesce(sum(v) filter (where k = 'move.n'), 0) moves, coalesce(sum(v) filter (where k = 'move.slow'), 0) slow,
                coalesce(sum(v) filter (where k = 'error'), 0) errors, coalesce(sum(v) filter (where k = 'refused'), 0) refused, coalesce(sum(v) filter (where k = 'pack-'), 0) packs,
                coalesce(sum(v) filter (where k = 'in'), 0) st_in, coalesce(sum(v) filter (where k = 'out'), 0) st_out
            from public.stats_hours where hour >= p_now - interval '48 hours' group by hour) x),
        'hourPlayers', (select coalesce(jsonb_agg(jsonb_build_array(x.h, x.n) order by x.h), '[]'::jsonb) from (
            select floor(extract(epoch from hour) * 1000)::bigint h, count(*) n from public.stats_hour_users where hour >= p_now - interval '48 hours' group by hour) x),
        'hourMade', (select coalesce(jsonb_agg(jsonb_build_array(x.h, x.n) order by x.h), '[]'::jsonb) from (
            select floor(extract(epoch from date_trunc('hour', created_at)) * 1000)::bigint h, count(*) n from public.cards
            where created_at >= p_now - interval '48 hours' and not split_part(card_id, '__', 1) = any(p_skip) group by 1) x),
        'sums', (select coalesce(jsonb_object_agg(x.k, x.v), '{}'::jsonb) from (
            select k, case when k like 'max.%' then max(v) else sum(v) end v from public.stats_days where day between d0 and d1 group by k) x),
        'todaySums', (select coalesce(jsonb_object_agg(k, v), '{}'::jsonb) from public.stats_days where day = d1 and (k like 'move.%' or k like 'max.%')),
        'played', (select coalesce(jsonb_agg(jsonb_build_array(x.day, x.n) order by x.day), '[]'::jsonb) from (select day, count(distinct user_id) n from public.stats_users group by day) x),
        -- what players did: [key, player-days, players, times] in these days, and player-days in as many days before
        'did', (select coalesce(jsonb_agg(jsonb_build_array(x.k, x.days, x.users, x.v, x.prev) order by x.k), '[]'::jsonb) from (
            select k, count(*) filter (where day >= d0) days, count(distinct user_id) filter (where day >= d0) users, coalesce(sum(v) filter (where day >= d0), 0) v,
                count(*) filter (where day < d0) prev
            from public.stats_users where day between was and d1 and k not like 'max.%' group by k) x),
        -- the highest of a player in a day, lately (a week) and ever: what may look unusual, and the records
        'odd', (select coalesce(jsonb_agg(jsonb_build_array(x.k, x.day, x.user_id, x.v, x.usual) order by x.k, x.v desc, x.day, x.user_id), '[]'::jsonb) from (
            select u.k, u.day, u.user_id, u.v, row_number() over (partition by u.k order by u.v desc, u.day, u.user_id) r,
                (select round(avg(o.v)) from public.stats_users o where o.k = u.k and o.user_id = u.user_id and o.day < u.day) usual
            from public.stats_users u where u.k in ('opened', 'refused', 'max.coins') and u.day > d1 - 7) x where x.r <= 5),
        'mostPacks', (select jsonb_build_array(day, user_id, v) from public.stats_users where k = 'opened' order by v desc, day limit 1),
        'fights', (select coalesce(jsonb_agg(jsonb_build_array(x.mode, x.card, x.n, x.w, x.en, x.ew, x.ex, x.dn, x.dmg, x.team, x.taken, x.heal, x.alive) order by x.mode, x.card), '[]'::jsonb) from (
            select mode, card, sum(n) n, sum(w) w, sum(en) en, sum(ew) ew, sum(ex) ex, sum(dn) dn, sum(dmg) dmg, sum(team) team, sum(taken) taken, sum(heal) heal, sum(alive) alive
            from public.stats_cards where day between d0 and d1 group by mode, card) x),
        'stages', (select coalesce(jsonb_agg(jsonb_build_array(user_id, stage, tries, floor(extract(epoch from won_at) * 1000)::bigint) order by user_id, stage), '[]'::jsonb) from public.stats_stages));
    out := out || jsonb_build_object(
        -- the Market. up: what is for sale now; sold: the last sales of the Auction House; bz: the Bazaar's, those of a minute together
        'up', (select coalesce(jsonb_agg(jsonb_build_object('seller', l.seller, 'card', l.card, 'price', l.price, 'auction', l.auction, 'bid', l.bid, 'bids', l.bids,
                'ends', floor(extract(epoch from l.ends_at) * 1000)::bigint) order by l.id desc), '[]'::jsonb)
            from (select * from public.market_listings where state = 'open' and ends_at > p_now order by id desc limit 300) l),
        'sold', (select coalesce(jsonb_agg(jsonb_build_object('seller', l.seller, 'buyer', l.buyer, 'card', l.card, 'price', case when l.auction then l.bid else l.price end, 'auction', l.auction, 'bids', l.bids,
                'at', floor(extract(epoch from l.sold_at) * 1000)::bigint) order by l.sold_at desc, l.id desc), '[]'::jsonb)
            from (select * from public.market_listings where state in ('sold', 'won') and sold_at >= t0 order by sold_at desc, id desc limit 400) l),
        'bz', (select coalesce(jsonb_agg(jsonb_build_array(x.item, x.n, x.coins, floor(extract(epoch from x.at) * 1000)::bigint) order by x.at desc, x.item), '[]'::jsonb) from (
            select item, count(*) n, sum(price) coins, max(at) at from public.market_sales where listing is null and at >= t0 group by item, date_trunc('minute', at) order by max(at) desc, item limit 60) x),
        'traded', (select coalesce(jsonb_agg(jsonb_build_array(x.day, x.house, x.bazaar) order by x.day), '[]'::jsonb) from (
            select (at at time zone 'utc')::date as day, coalesce(sum(price) filter (where listing is not null), 0) house, coalesce(sum(price) filter (where listing is null), 0) bazaar
            from public.market_sales group by 1) x),
        'hourTraded', (select coalesce(jsonb_agg(jsonb_build_array(x.h, x.house, x.bazaar) order by x.h), '[]'::jsonb) from (
            select floor(extract(epoch from date_trunc('hour', at)) * 1000)::bigint h, coalesce(sum(price) filter (where listing is not null), 0) house,
                coalesce(sum(price) filter (where listing is null), 0) bazaar
            from public.market_sales where at >= p_now - interval '48 hours' group by 1) x),
        'items', (select coalesce(jsonb_agg(jsonb_build_array(x.item, x.n, x.avg, x.was) order by x.n desc, x.item), '[]'::jsonb) from (
            select item, count(*) filter (where at >= t0) n, round(avg(price) filter (where at >= t0)) avg, round(avg(price) filter (where at < t0)) was
            from public.market_sales where at >= tw group by item) x where x.n > 0),
        'shelf', (select jsonb_build_object('put', count(*) filter (where listed_at >= t0), 'sold', count(*) filter (where state in ('sold', 'won') and sold_at >= t0),
                'back', count(*) filter (where state in ('back', 'cancelled') and listed_at >= t0),
                'half', floor(extract(epoch from percentile_cont(0.5) within group (order by sold_at - listed_at) filter (where state in ('sold', 'won') and sold_at >= t0)) * 1000)::bigint)
            from public.market_listings),
        'traders', (select coalesce(jsonb_agg(jsonb_build_array(x.u, x.sold, x.bought) order by x.sold + x.bought desc, x.u), '[]'::jsonb) from (
            select t.u, sum(t.sold) sold, sum(t.bought) bought from (
                select seller u, case when auction then bid else price end sold, 0 bought from public.market_listings where state in ('sold', 'won') and sold_at >= t0
                union all select buyer, 0, case when auction then bid else price end from public.market_listings where state in ('sold', 'won') and sold_at >= t0 and buyer is not null) t
            group by t.u) x),
        'topSale', (select jsonb_build_object('seller', seller, 'buyer', buyer, 'card', card, 'price', case when auction then bid else price end, 'at', floor(extract(epoch from sold_at) * 1000)::bigint)
            from public.market_listings where state in ('sold', 'won') order by case when auction then bid else price end desc, id limit 1),
        'book', (select coalesce(jsonb_agg(jsonb_build_array(x.item, x.sell, x.sell_n, x.buy, x.buy_n) order by x.sell_n + x.buy_n desc, x.item), '[]'::jsonb) from (
            select item, min(price) filter (where side = 'sell') sell, coalesce(sum(left_n) filter (where side = 'sell'), 0) sell_n, max(price) filter (where side = 'buy') buy,
                coalesce(sum(left_n) filter (where side = 'buy'), 0) buy_n
            from public.market_orders where state = 'open' and left_n > 0 group by item) x),
        'waiting', (select jsonb_build_array(coalesce(sum(price * left_n), 0), count(distinct player)) from public.market_orders where state = 'open' and left_n > 0 and side = 'buy'),
        -- the casino and the treasures
        'casino', (select coalesce(jsonb_agg(jsonb_build_object('user', user_id, 'day', day, 'bet', d_bet, 'net', d_net, 'allBet', e_bet, 'allNet', e_net, 'win', e_win, 'game', e_game) order by user_id), '[]'::jsonb) from public.casino_board),
        'finds', (select coalesce(jsonb_agg(jsonb_build_array(f.user_id, f.card, f.n, floor(extract(epoch from f.at) * 1000)::bigint) order by f.at desc, f.id desc), '[]'::jsonb)
            from (select * from public.treasure_finds order by at desc, id desc limit 200) f),
        -- the mine: each day (the live ones, then those gone, kept in short), newest first: [day, broken, hits, players, things]
        'mine', (select coalesce(jsonb_agg(jsonb_build_array(x.day, x.broken, x.hits, x.players, x.things) order by x.day desc), '[]'::jsonb) from (
            select c.day, coalesce(string_agg(c.cell::text, ',') filter (where c.hits >= c.hp), '') broken, coalesce(sum(c.hits), 0)::int hits,
                (select count(distinct h.user_id) from public.mine_hits h where h.day = c.day)::int players,
                (select count(*) from public.mine_things t where t.day = c.day)::int things
            from public.mine_cells c group by c.day
            union all select d.day, d.broken, d.hits, d.players, d.things from public.mine_days d
            where not exists (select 1 from public.mine_cells c where c.day = d.day)
            order by day desc limit 60) x));
    out := out || jsonb_build_object(
        -- trades between players (the post box, live trades too: swap_offers), by when they were sent. swaps: the done ones
        -- of these days, newest first (took: what the taker gave back); swapEnds: how those sent in these days ended, by
        -- state; swapDays and swapHours: the done ones, [day or hour (ms), swaps, gifts], since the first and the last 48 hours
        'swaps', (select coalesce(jsonb_agg(jsonb_build_object('from', o.sender, 'to', o.taker, 'kind', o.kind, 'give', o.give, 'took', coalesce(o.took, '{}'::jsonb),
                'heart', o.heart, 'at', floor(extract(epoch from o.at) * 1000)::bigint) order by o.at desc, o.id desc), '[]'::jsonb)
            from (select * from public.swap_offers where state = 'done' and at >= t0 order by at desc, id desc limit 400) o),
        'swapEnds', (select coalesce(jsonb_object_agg(x.state, x.n), '{}'::jsonb) from (
            select state, count(*) n from public.swap_offers where at >= t0 group by state) x),
        'swapDays', (select coalesce(jsonb_agg(jsonb_build_array(x.day, x.swaps, x.gifts) order by x.day), '[]'::jsonb) from (
            select (at at time zone 'utc')::date as day, count(*) filter (where kind = 'swap') swaps, count(*) filter (where kind = 'gift') gifts
            from public.swap_offers where state = 'done' group by 1) x),
        'swapHours', (select coalesce(jsonb_agg(jsonb_build_array(x.h, x.swaps, x.gifts) order by x.h), '[]'::jsonb) from (
            select floor(extract(epoch from date_trunc('hour', at)) * 1000)::bigint h, count(*) filter (where kind = 'swap') swaps, count(*) filter (where kind = 'gift') gifts
            from public.swap_offers where state = 'done' and at >= p_now - interval '48 hours' group by 1) x));
    out := out || jsonb_build_object(
        -- (2026-12-31) what players did with each other (server/record.js social.), by the day since it was first counted:
        -- [day, { key: n }]
        'social', (select coalesce(jsonb_agg(jsonb_build_array(x.day, x.kv) order by x.day), '[]'::jsonb) from (
            select day, jsonb_object_agg(k, v) kv from public.stats_days where k like 'social.%' group by day) x));
    return out;
end $$;
revoke all on function public.stats_read(uuid, int, timestamptz, text[]) from public, anon, authenticated;
grant execute on function public.stats_read(uuid, int, timestamptz, text[]) to service_role;

-- ---------------------------------------------------------------- polls: what the owner asks the players
-- Written on the owner's page (the "admin" function, poll_admin), answered from the mailbox (the "play" function,
-- polls_for and poll_vote). A player votes once and may change it while the poll is open. No player can read the
-- tables; the functions give the votes of each answer added up, never who gave them.
create table if not exists public.polls (
    id      bigint generated always as identity primary key,
    q       text not null check (char_length(q) between 1 and 160),
    options jsonb not null check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 10),
    made_at timestamptz not null default now(),
    ends_at timestamptz                                          -- (null: until the owner closes it)
);
create table if not exists public.poll_votes (
    poll_id  bigint not null references public.polls (id) on delete cascade,
    user_id  uuid not null references auth.users (id) on delete cascade,
    pick     int not null check (pick between 0 and 9),
    voted_at timestamptz not null default now(),
    primary key (poll_id, user_id)
);
create index if not exists poll_votes_user on public.poll_votes (user_id);
-- (later: a poll may let players write a few words with their vote, `write`; what they wrote is the vote's `note`)
alter table public.polls add column if not exists write boolean not null default false;
alter table public.poll_votes add column if not exists note text check (char_length(note) <= 200);
-- (later: up to 10 answers, not 6; js/game/polls.js POLL.max. The checks of tables made before are swapped)
alter table public.polls drop constraint if exists polls_options_check;
alter table public.polls add constraint polls_options_check check (jsonb_typeof(options) = 'array' and jsonb_array_length(options) between 2 and 10);
alter table public.poll_votes drop constraint if exists poll_votes_pick_check;
alter table public.poll_votes add constraint poll_votes_pick_check check (pick between 0 and 9);
alter table public.polls enable row level security;
alter table public.poll_votes enable row level security;
revoke all on public.polls, public.poll_votes from anon, authenticated;
grant select, insert, update, delete on public.polls, public.poll_votes to service_role;

-- The votes of each answer, in their order: [3, 0, 1].
create or replace function public.poll_counts(p_poll bigint) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg((select count(*) from public.poll_votes v where v.poll_id = p.id and v.pick = o.i - 1) order by o.i), '[]'::jsonb)
    from public.polls p cross join lateral jsonb_array_elements(p.options) with ordinality as o(a, i) where p.id = p_poll;
$$;
revoke all on function public.poll_counts(bigint) from public, anon, authenticated;
grant execute on function public.poll_counts(bigint) to service_role;

-- The polls a player deleted from their mailbox (poll_drop: their vote, if any, still counts). (0.47.45)
create table if not exists public.poll_hidden (
    poll_id  bigint not null references public.polls (id) on delete cascade,
    user_id  uuid not null references auth.users (id) on delete cascade,
    primary key (poll_id, user_id)
);
alter table public.poll_hidden enable row level security;
revoke all on public.poll_hidden from anon, authenticated;
grant select, insert, update, delete on public.poll_hidden to service_role;

create or replace function public.poll_drop(p_user uuid, p_poll bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
    if not exists (select 1 from public.polls where id = p_poll) then return false; end if;
    insert into public.poll_hidden (poll_id, user_id) values (p_poll, p_user) on conflict do nothing;
    return true;
end $$;
revoke all on function public.poll_drop(uuid, bigint) from public, anon, authenticated;
grant execute on function public.poll_drop(uuid, bigint) to service_role;

-- A player's polls: the open ones and those closed in the last week, newest first. The votes are told once the
-- player has voted, or the poll is closed. Times are in ms.
create or replace function public.polls_for(p_user uuid, p_now timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'q', x.q, 'options', x.options, 'at', floor(extract(epoch from x.made_at) * 1000)::bigint,
            'ends', floor(extract(epoch from x.ends_at) * 1000)::bigint, 'pick', x.pick, 'write', x.write, 'note', x.note,
            'counts', case when x.pick is not null or x.ends_at <= p_now then public.poll_counts(x.id) end) order by x.id desc), '[]'::jsonb)
    from (select p.*, v.pick, v.note from public.polls p left join public.poll_votes v on v.poll_id = p.id and v.user_id = p_user
        where (p.ends_at is null or p.ends_at > p_now - interval '7 days')
          and not exists (select 1 from public.poll_hidden d where d.poll_id = p.id and d.user_id = p_user)
        order by (p.ends_at is null or p.ends_at > p_now) desc, p.id desc limit 10) x;      -- (the open ones first: one left open never drops off)
$$;
revoke all on function public.polls_for(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.polls_for(uuid, timestamptz) to service_role;

-- A vote (again: it is changed), with what the player wrote (`p_note`, kept only on a poll that lets them write;
-- empty: nothing). False when the poll is closed or has no such answer. (The older one without a note goes.)
drop function if exists public.poll_vote(uuid, bigint, int, timestamptz);
create or replace function public.poll_vote(p_user uuid, p_poll bigint, p_pick int, p_now timestamptz, p_note text default null) returns boolean
language plpgsql security definer set search_path = public as $$
declare
    v_note text;
begin
    if not exists (select 1 from public.polls where id = p_poll and (ends_at is null or ends_at > p_now) and p_pick >= 0 and p_pick < jsonb_array_length(options)) then return false; end if;
    v_note := case when (select write from public.polls where id = p_poll) then nullif(left(btrim(coalesce(p_note, '')), 200), '') end;
    insert into public.poll_votes (poll_id, user_id, pick, voted_at, note) values (p_poll, p_user, p_pick, p_now, v_note)
        on conflict (poll_id, user_id) do update set pick = excluded.pick, voted_at = excluded.voted_at, note = excluded.note;
    return true;
end $$;
revoke all on function public.poll_vote(uuid, bigint, int, timestamptz, text) from public, anon, authenticated;
grant execute on function public.poll_vote(uuid, bigint, int, timestamptz, text) to service_role;

-- The owner's side (null for anybody else): p_do is 'list', 'new' (p_poll: { q, options, days }, days 0: no end),
-- 'end' or 'delete' ({ id }). Gives the last 50 polls, newest first, with the votes of each answer, and on a poll that
-- lets players write, what they wrote: [pick, note, ms], the newest 200 (never who).
create or replace function public.poll_admin(p_user uuid, p_do text, p_poll jsonb, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    d int := coalesce((p_poll ->> 'days')::int, 0);
begin
    if not exists (select 1 from public.owners where user_id = p_user) then return null; end if;
    if p_do = 'new' then
        insert into public.polls (q, options, made_at, ends_at, write) values (p_poll ->> 'q', p_poll -> 'options', p_now, case when d > 0 then p_now + make_interval(days => d) end,
            coalesce((p_poll ->> 'write')::boolean, false));
    elsif p_do = 'end' then
        update public.polls set ends_at = p_now where id = (p_poll ->> 'id')::bigint and (ends_at is null or ends_at > p_now);
    elsif p_do = 'delete' then
        delete from public.polls where id = (p_poll ->> 'id')::bigint;
    end if;
    return (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'q', x.q, 'options', x.options, 'at', floor(extract(epoch from x.made_at) * 1000)::bigint,
            'ends', floor(extract(epoch from x.ends_at) * 1000)::bigint, 'counts', public.poll_counts(x.id), 'write', x.write,
            'notes', case when x.write then (select coalesce(jsonb_agg(jsonb_build_array(n.pick, n.note, floor(extract(epoch from n.voted_at) * 1000)::bigint) order by n.voted_at desc), '[]'::jsonb)
                from (select pick, note, voted_at from public.poll_votes where poll_id = x.id and note is not null order by voted_at desc limit 200) n) end) order by x.id desc), '[]'::jsonb)
        from (select * from public.polls order by id desc limit 50) x);
end $$;
revoke all on function public.poll_admin(uuid, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.poll_admin(uuid, text, jsonb, timestamptz) to service_role;

-- ---------------------------------------------------------------- feedback: what the players tell the owner
-- Sent from the button under the bell (the "play" function, feedback_send), read and answered on the owner's page
-- (the "admin" function, feedback_admin); a player sees the answers in the mailbox (feedback_for) and may delete one
-- there (feedback_drop). Only players with a confirmed email send (the play function checks). No player can read the table.
create table if not exists public.feedback (
    id         bigint generated always as identity primary key,
    user_id    uuid not null references auth.users (id) on delete cascade,
    kind       text not null check (kind in ('bug', 'idea', 'feedback', 'balance', 'question', 'other')),
    body       text not null check (char_length(body) between 1 and 1000),
    info       jsonb not null default '{}'::jsonb,          -- (the version, place, screen and browser it was sent from)
    made_at    timestamptz not null default now(),
    reply      text check (char_length(reply) between 1 and 1000),
    replied_at timestamptz,
    done       boolean not null default false,             -- (the owner put it away)
    hidden     boolean not null default false              -- (the player deleted the answer from their mailbox)
);
alter table public.feedback add column if not exists hidden boolean not null default false;   -- (for a table made before it)
alter table public.feedback add column if not exists completed boolean not null default false;   -- (the owner did what it asked: 0.47.17)
create index if not exists feedback_user on public.feedback (user_id, made_at desc);
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;
grant select, insert, update, delete on public.feedback to service_role;

-- A message: 'ok', or 'many' when this player sent 10 in the last 24 hours.
create or replace function public.feedback_send(p_user uuid, p_kind text, p_body text, p_info jsonb, p_now timestamptz) returns text
language plpgsql security definer set search_path = public as $$
begin
    -- (one player's messages counted and saved one at a time: sent all at once, they still stop at 10)
    perform pg_advisory_xact_lock(hashtext('feedback_send'), hashtext(p_user::text));
    if (select count(*) from public.feedback where user_id = p_user and made_at > p_now - interval '24 hours') >= 10 then return 'many'; end if;
    insert into public.feedback (user_id, kind, body, info, made_at) values (p_user, p_kind, p_body, coalesce(p_info, '{}'::jsonb), p_now);
    return 'ok';
end $$;
revoke all on function public.feedback_send(uuid, text, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.feedback_send(uuid, text, text, jsonb, timestamptz) to service_role;

-- A player's own messages of the last 60 days, newest first, with the answers; not those they deleted. Times are in ms.
create or replace function public.feedback_for(p_user uuid, p_now timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'text', x.body, 'at', floor(extract(epoch from x.made_at) * 1000)::bigint,
            'reply', x.reply, 'replied', floor(extract(epoch from x.replied_at) * 1000)::bigint) order by x.id desc), '[]'::jsonb)
    from (select * from public.feedback where user_id = p_user and not hidden and made_at > p_now - interval '60 days'
          order by (reply is not null) desc, id desc limit 30) x;          -- (the answered ones first: an answer to an old message still comes)
$$;
revoke all on function public.feedback_for(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.feedback_for(uuid, timestamptz) to service_role;

-- A player deletes an answer from their mailbox (their own, answered message only): whether there was one.
create or replace function public.feedback_drop(p_user uuid, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
begin
    update public.feedback set hidden = true where id = p_id and user_id = p_user and reply is not null;
    return found;
end $$;
revoke all on function public.feedback_drop(uuid, bigint) from public, anon, authenticated;
grant execute on function public.feedback_drop(uuid, bigint) to service_role;

-- The owner's side (null for anybody else): p_do is 'list', 'reply' ({ id, reply }; an empty reply takes it back, a new
-- one goes to the mailbox again even if the player had deleted the old),
-- 'done' ({ id, done }) or 'delete' ({ id }). Gives the newest 300 messages, each with the sender's seed and profile
-- (the admin function makes their name of them, and sends no account id out).
create or replace function public.feedback_admin(p_user uuid, p_do text, p_arg jsonb, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_id bigint := (p_arg ->> 'id')::bigint;
    v_reply text := nullif(btrim(coalesce(p_arg ->> 'reply', '')), '');
begin
    if not exists (select 1 from public.owners where user_id = p_user) then return null; end if;
    if p_do = 'reply' then
        update public.feedback set reply = v_reply, replied_at = case when v_reply is null then null else p_now end, hidden = false where id = v_id;
    elsif p_do = 'done' then
        update public.feedback set done = coalesce((p_arg ->> 'done')::boolean, true) where id = v_id;
    elsif p_do = 'completed' then
        update public.feedback set completed = coalesce((p_arg ->> 'completed')::boolean, true) where id = v_id;
    elsif p_do = 'delete' then
        delete from public.feedback where id = v_id;
    end if;
    return (select coalesce(jsonb_agg(jsonb_build_object('id', x.id, 'kind', x.kind, 'text', x.body, 'info', x.info, 'at', floor(extract(epoch from x.made_at) * 1000)::bigint,
            'reply', x.reply, 'replied', floor(extract(epoch from x.replied_at) * 1000)::bigint, 'done', x.done, 'completed', x.completed, 'hidden', x.hidden,
            'seed', s.data -> 'seed', 'profile', s.data -> 'profile', 'level', s.data #> '{player,xp}') order by x.id desc), '[]'::jsonb)
        from (select * from public.feedback order by id desc limit 300) x left join public.saves s on s.user_id = x.user_id);
end $$;
revoke all on function public.feedback_admin(uuid, text, jsonb, timestamptz) from public, anon, authenticated;
grant execute on function public.feedback_admin(uuid, text, jsonb, timestamptz) to service_role;

-- ---------------------------------------------------------------- switches: parts of the game the owner shuts for a while
-- Set on the owner's stats page (the "admin" function, switch_admin), read by the "play" function (every 15 s at most:
-- server/play.js), which refuses the moves of what is off and tells every page, which sends its player out of it
-- (js/data/features.js SWITCHES: the ids; a town building's lock is a row of its id too, off while it is locked: LOCKS). A
-- row stays when switched on again (off false). No player can read the table.
create table if not exists public.switches (
    id         text primary key check (id ~ '^[a-z]{1,24}$'),
    off        boolean not null default false,
    changed_at timestamptz not null default now()
);
alter table public.switches enable row level security;
revoke all on public.switches from anon, authenticated;
grant select, insert, update, delete on public.switches to service_role;

-- The owner's: p_id null lists them; else sets that one off (p_off true) or on. Null for anybody but an owner.
create or replace function public.switch_admin(p_user uuid, p_id text, p_off boolean, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    was timestamptz;
begin
    if not exists (select 1 from public.owners where user_id = p_user) then return null; end if;
    -- (the Market on again: its listings get the time it was off, so that no auction ended while nobody could bid)
    if p_id = 'market' and not coalesce(p_off, false) then
        select changed_at into was from public.switches where id = 'market' and off;
        if found then update public.market_listings set ends_at = ends_at + (p_now - was) where state = 'open' and ends_at > was; end if;
    end if;
    if p_id is not null then
        insert into public.switches (id, off, changed_at) values (p_id, coalesce(p_off, false), p_now)
            on conflict (id) do update set off = excluded.off, changed_at = excluded.changed_at;
    end if;
    return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'off', off, 'at', changed_at) order by id), '[]'::jsonb) from public.switches);
end $$;
revoke all on function public.switch_admin(uuid, text, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.switch_admin(uuid, text, boolean, timestamptz) to service_role;

-- ---------------------------------------------------------------- the mine under the Mountains
-- One mine a day, dug together (js/game/mine.js). mine_cells: everybody's hits on a cell of a day's mine, and how
-- many it takes (hp: the server works it out from the day's layout). mine_hits: each player's hits on it, and
-- whether theirs was the hit that broke it. Days older than the last two are deleted as new hits come.
create table if not exists public.mine_cells (
    day  text not null check (day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}v[0-9]+$'),     -- (the day and the layout's number: js/game/mine.js mineKey)
    cell int not null check (cell >= 0 and cell < 65536),
    hits int not null default 0,
    hp   int not null check (hp > 0),
    primary key (day, cell)
);
alter table public.mine_cells enable row level security;
revoke all on public.mine_cells from anon, authenticated;
grant select, insert, update, delete on public.mine_cells to service_role;

create table if not exists public.mine_hits (
    day     text not null,
    cell    int not null,
    user_id uuid not null references auth.users (id) on delete cascade,
    n       int not null default 0,
    broke   boolean not null default false,
    primary key (day, cell, user_id),
    foreign key (day, cell) references public.mine_cells (day, cell) on delete cascade
);
create index if not exists mine_hits_user on public.mine_hits (user_id, day);
alter table public.mine_hits enable row level security;
revoke all on public.mine_hits from anon, authenticated;
grant select, insert, update, delete on public.mine_hits to service_role;

-- mine_things: the supplies put down in a day's mine (js/game/minework.js): one on a cell, `code` s (a support),
-- l (a lantern) or r (a rail). They go with the day's cells.
create table if not exists public.mine_things (
    day     text not null check (day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}v[0-9]+$'),
    cell    int not null check (cell >= 0 and cell < 65536),
    code    text not null check (code in ('s', 'l', 'r')),
    user_id uuid not null references auth.users (id) on delete cascade,
    at      timestamptz not null default now(),
    primary key (day, cell)
);
alter table public.mine_things enable row level security;
revoke all on public.mine_things from anon, authenticated;
grant select, insert, update, delete on public.mine_things to service_role;

-- mine_days: each day gone, in short (for the owner's stats page: how far the players got, to size the mine by):
-- the cells broken ("cell,cell,..."), all the hits, how many players dug, how many things were put down.
create table if not exists public.mine_days (
    day     text primary key,
    broken  text not null default '',
    hits    int not null default 0,
    players int not null default 0,
    things  int not null default 0
);
alter table public.mine_days enable row level security;
revoke all on public.mine_days from anon, authenticated;
grant select, insert, update, delete on public.mine_days to service_role;

-- Up to p_n hits on a cell by a player: only as many as it still takes. Returns { hits, used, broke }.
create or replace function public.mine_hit(p_user uuid, p_day text, p_cell int, p_n int, p_hp int, p_oldest text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    h int;
    hp int;
    u int;
begin
    -- (10,000 at most a call, js/game/mine.js HIT_MOST: more than any rock of the deepest floor takes, so a blast is one
    -- call a rock; it was 200 before the floors below the second, 2026-12-26)
    if p_n < 1 or p_n > 10000 or p_hp < 1 then
        raise exception 'mine_hit: not a hit';
    end if;
    -- (a day going: what was dug in it kept in short for the owner's stats page first, then the day deleted)
    if exists (select 1 from public.mine_cells where day < p_oldest) then
        insert into public.mine_days (day, broken, hits, players, things)
        select c.day, coalesce(string_agg(c.cell::text, ',') filter (where c.hits >= c.hp), ''), coalesce(sum(c.hits), 0)::int,
            (select count(distinct h.user_id) from public.mine_hits h where h.day = c.day)::int,
            (select count(*) from public.mine_things t where t.day = c.day)::int
        from public.mine_cells c where c.day < p_oldest group by c.day
        on conflict (day) do nothing;
        delete from public.mine_cells where day < p_oldest;
    end if;
    -- (a day's supplies go with it, also a day nothing was hit in: as memory-db's)
    delete from public.mine_things where day < p_oldest;
    insert into public.mine_cells (day, cell, hp) values (p_day, p_cell, p_hp) on conflict (day, cell) do nothing;
    select c.hits, c.hp into h, hp from public.mine_cells c where c.day = p_day and c.cell = p_cell for update;
    u := greatest(0, least(p_n, hp - h));
    if u > 0 then
        update public.mine_cells set hits = h + u where day = p_day and cell = p_cell;
        insert into public.mine_hits (day, cell, user_id, n, broke) values (p_day, p_cell, p_user, u, h + u >= hp)
            on conflict (day, cell, user_id) do update set n = public.mine_hits.n + u, broke = public.mine_hits.broke or h + u >= hp;
    end if;
    return jsonb_build_object('hits', h + u, 'used', u, 'broke', u > 0 and h + u >= hp);
end $$;
revoke all on function public.mine_hit(uuid, text, int, int, int, text) from public, anon, authenticated;
grant execute on function public.mine_hit(uuid, text, int, int, int, text) to service_role;

-- A day's hits and things, as one short text "cell:hits,cell:hits,...|cell:code,...": one answer however many cells
-- were hit (no row cap), and little to send.
create or replace function public.mine_look(p_day text) returns text
language sql stable security definer set search_path = public as $$
    select coalesce((select string_agg(c.cell || ':' || c.hits, ',') from public.mine_cells c where c.day = p_day), '') || '|'
        || coalesce((select string_agg(t.cell || ':' || t.code, ',') from public.mine_things t where t.day = p_day), '');
$$;
revoke all on function public.mine_look(text) from public, anon, authenticated;
grant execute on function public.mine_look(text) to service_role;

-- Things put down by a player (p_cells, all of one code), on the cells with none yet, while the day has fewer than
-- p_most. Returns the cells put on.
create or replace function public.mine_put(p_user uuid, p_day text, p_cells int[], p_code text, p_most int) returns int[]
language plpgsql security definer set search_path = public as $$
declare
    room int;
    done int[];
begin
    if p_code not in ('s', 'l', 'r') or coalesce(array_length(p_cells, 1), 0) not between 1 and 40 then
        raise exception 'mine_put: not a thing';
    end if;
    perform pg_advisory_xact_lock(hashtext('mine_put:' || p_day));
    room := p_most - (select count(*) from public.mine_things where day = p_day);
    with put as (
        insert into public.mine_things (day, cell, code, user_id)
        select p_day, c, p_code, p_user from (select distinct unnest(p_cells) c) x limit greatest(0, room)
        on conflict (day, cell) do nothing returning cell)
    select coalesce(array_agg(cell), '{}') into done from put;
    return done;
end $$;
revoke all on function public.mine_put(uuid, text, int[], text, int) from public, anon, authenticated;
grant execute on function public.mine_put(uuid, text, int[], text, int) to service_role;

-- The cells of those days that a player hit and that have given way, and that they have not taken yet (`p_got`:
-- { day: [cell, ...] } from their save): their finds are theirs to take. One jsonb answer: [[day, cell, n, broke], ...].
drop function if exists public.mine_mine(uuid, text[]);
create or replace function public.mine_mine(p_user uuid, p_days text[], p_got jsonb) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_array(h.day, h.cell, h.n, h.broke)), '[]'::jsonb)
    from public.mine_hits h join public.mine_cells c on c.day = h.day and c.cell = h.cell
    where h.user_id = p_user and h.day = any (p_days) and c.hits >= c.hp
      and not coalesce((p_got -> h.day) @> to_jsonb(h.cell), false);
$$;
revoke all on function public.mine_mine(uuid, text[], jsonb) from public, anon, authenticated;
grant execute on function public.mine_mine(uuid, text[], jsonb) to service_role;

-- The mine's leaderboard, by the mine (js/game/minelog.js). Written and read only by the "play" function. Its prizes
-- (since 0.48.56): mine_prizes_due, below.
-- One row a player: `day` (UTC) and that day's numbers (d_*: null when they did not mine that day), and those of all
-- time (e_*): the blocks broken by their hits, and the Mining XP got (of all time: their Mining level). Safe to run again.
create table if not exists public.mine_board (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    name       text not null check (char_length(name) <= 40),
    day        text not null default '',
    d_cells    bigint,
    d_xp       bigint,
    e_cells    bigint not null default 0,
    e_xp       bigint not null default 0,
    updated_at timestamptz not null default now()
);
alter table public.mine_board enable row level security;
revoke all on public.mine_board from anon, authenticated;
grant select, insert, update, delete on public.mine_board to service_role;

-- One set of tabs: of the day p_day, or of all time (p_ever). The first p_n rows of each tab ({ name, cells, xp, me, k }:
-- k its place, rows even sharing one; a tab lists only the rows with some of its number), and where p_user stands on each.
-- (The orders are js/game/minelog.js MINE_BOARDS.)
create or replace function public.mine_tabs(p_user uuid, p_n int, p_day text, p_ever boolean) returns jsonb
language sql stable security definer set search_path = public as $$
    with b as (
        select user_id, name,
               case when p_ever then e_cells else coalesce(d_cells, 0) end as cells,
               case when p_ever then e_xp else coalesce(d_xp, 0) end as xp
        from public.mine_board
        where p_ever or day = p_day
    ), c as (
        select *, row_number() over (order by cells desc, user_id) as n, rank() over (order by cells desc) as k from b where cells > 0
    ), x as (
        select *, row_number() over (order by xp desc, user_id) as n, rank() over (order by xp desc) as k from b where xp > 0
    )
    select jsonb_build_object(
        'blocks', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'cells', cells, 'xp', xp, 'me', user_id = p_user, 'k', k) order by n) from c where n <= p_n), '[]'::jsonb),
        'level', coalesce((select jsonb_agg(jsonb_build_object('name', name, 'cells', cells, 'xp', xp, 'me', user_id = p_user, 'k', k) order by n) from x where n <= p_n), '[]'::jsonb),
        'mine', jsonb_build_object('blocks', (select k from c where user_id = p_user), 'level', (select k from x where user_id = p_user)));
$$;
revoke all on function public.mine_tabs(uuid, int, text, boolean) from public, anon, authenticated;
grant execute on function public.mine_tabs(uuid, int, text, boolean) to service_role;

create or replace function public.mine_board_top(p_user uuid, p_n int, p_day text) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('day', public.mine_tabs(p_user, p_n, p_day, false), 'ever', public.mine_tabs(p_user, p_n, p_day, true));
$$;
revoke all on function public.mine_board_top(uuid, int, text) from public, anon, authenticated;
grant execute on function public.mine_board_top(uuid, int, text) to service_role;

-- The mine's leaderboard's prizes (0.48.56, the owner's ask of 2026-12-30): the first three on each tab, the blocks and the
-- Mining XP, when a day began (decided by that day's first look), as the casino's (casino_prizes_due). Safe to run again.
create table if not exists public.mine_prize_days (day text primary key check (day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'));
create table if not exists public.mine_prizes (
    day     text not null references public.mine_prize_days (day) on delete cascade,
    board   text not null check (board in ('blocks', 'level')),
    user_id uuid not null references auth.users (id) on delete cascade,
    place   int not null check (place between 1 and 3),
    players int,
    primary key (day, board, user_id)
);
alter table public.mine_prize_days enable row level security;
alter table public.mine_prizes enable row level security;
revoke all on public.mine_prize_days, public.mine_prizes from anon, authenticated;
grant select, insert, update, delete on public.mine_prize_days, public.mine_prizes to service_role;

-- A day's first call decides the first three on each tab of the day before (the last day mined, never one an earlier day
-- already decided; a tab's number above nothing; rows even share a place); every call gives p_user's prizes of the last
-- 30 days ([{ day, board, place, of }]).
create or replace function public.mine_prizes_due(p_user uuid, p_day text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_before text;
begin
    insert into public.mine_prize_days (day) values (p_day) on conflict (day) do nothing;
    if found then
        select max(b.day) into v_before from public.mine_board b
            where b.day < p_day and b.day >= coalesce((select max(d.day) from public.mine_prize_days d where d.day < p_day), '');
        insert into public.mine_prizes (day, board, user_id, place, players)
            select p_day, 'blocks', user_id, k, n from (select user_id, rank() over (order by d_cells desc) as k, count(*) over () as n
                from public.mine_board where day = v_before and d_cells > 0) x where k <= 3
            union all
            select p_day, 'level', user_id, k, n from (select user_id, rank() over (order by d_xp desc) as k, count(*) over () as n
                from public.mine_board where day = v_before and d_xp > 0) x where k <= 3;
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('day', day, 'board', board, 'place', place, 'of', players)) from public.mine_prizes
        where user_id = p_user and day <= p_day and day >= to_char(p_day::date - 30, 'YYYY-MM-DD')), '[]'::jsonb);
end $$;
revoke all on function public.mine_prizes_due(uuid, text) from public, anon, authenticated;
grant execute on function public.mine_prizes_due(uuid, text) to service_role;
-- ---------------------------------------------------------------- town projects
-- The Plaza's lot (js/game/town.js): one project at a time, the same for everybody, filled by everybody's gifts for as
-- many weeks as it takes (till 0.48.36: one a week). town_gives: how many of a material each player gave to an order
-- (`week`: its key, the project's id; a week's Monday for an order of before) (`name`: as they were called then, for the
-- plaque). Written and read only by the "play" function. Safe to run again.
create table if not exists public.town_gives (
    week    text not null check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or week ~ '^[a-z]{1,24}$'),     -- (the project's id, or the week's Monday)
    user_id uuid not null references auth.users (id) on delete cascade,
    item    text not null check (item ~ '^[a-z0-9_]{1,40}$'),
    name    text not null default '' check (char_length(name) <= 40),
    n       int not null default 0 check (n >= 0),
    at      timestamptz not null default now(),
    primary key (week, user_id, item)
);
alter table public.town_gives enable row level security;
revoke all on public.town_gives from anon, authenticated;
grant select, insert, update, delete on public.town_gives to service_role;
-- (0.48.36: an order's key is its project's id too; the table made before took a week's Monday only)
alter table public.town_gives drop constraint if exists town_gives_week_check;
alter table public.town_gives add constraint town_gives_week_check check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or week ~ '^[a-z]{1,24}$');
-- (0.48.36, once) The Town hall was the project of the week of 21 December 2026 and that week ended short of its last mark:
-- its gifts go on counting for it, under its own key (js/game/town.js ORDER_WEEK keeps that week's rows for it).
-- town_carried notes a week carried over, so that running this again (even after the owner took the Town hall down and
-- cleared its gifts) carries nothing twice.
create table if not exists public.town_carried (
    week text primary key,
    at   timestamptz not null default now()
);
alter table public.town_carried enable row level security;
revoke all on public.town_carried from anon, authenticated;
grant select, insert, update, delete on public.town_carried to service_role;
with carried as (insert into public.town_carried (week) values ('2026-12-21') on conflict do nothing returning week)
insert into public.town_gives (week, user_id, item, name, n, at)
    select 'townhall', g.user_id, g.item, g.name, g.n, g.at from public.town_gives g join carried c on g.week = c.week
    on conflict do nothing;

-- An order's gifts (p_week: its key), every player's, as [[user, name, item, n], ...]: one short answer however many gave.
create or replace function public.town_look(p_week text) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_array(g.user_id, g.name, g.item, g.n) order by g.user_id, g.item), '[]'::jsonb)
    from public.town_gives g where g.week = p_week and g.n > 0;
$$;
revoke all on function public.town_look(text) from public, anon, authenticated;
grant execute on function public.town_look(text) to service_role;

-- A player's gifts to an order (p_week: its key; p_gives: { item: n }), each only as many as its row still asks (p_caps:
-- { item: need }, from the server's rules): one at a time for an order (two players giving the last pieces at once cannot
-- both have them).
-- Returns { used: { item: n }, rows: town_look(p_week) }.
create or replace function public.town_give(p_user uuid, p_name text, p_week text, p_gives jsonb, p_caps jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    g record;
    had int;
    k int;
    used jsonb := '{}'::jsonb;
begin
    if (p_week !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' and p_week !~ '^[a-z]{1,24}$') or jsonb_typeof(p_gives) <> 'object' or jsonb_typeof(p_caps) <> 'object' then
        raise exception 'town_give: not a gift';
    end if;
    perform pg_advisory_xact_lock(hashtext('town_give:' || p_week));
    for g in select key as item, value from jsonb_each(p_gives) loop
        if jsonb_typeof(g.value) <> 'number' or (g.value)::text !~ '^[0-9]{1,6}$' or not (p_caps ? g.item) then
            raise exception 'town_give: not a gift';
        end if;
        select coalesce(sum(n), 0) into had from public.town_gives where week = p_week and item = g.item;
        k := greatest(0, least((g.value)::text::int, (p_caps ->> g.item)::int - had));
        if k > 0 then
            insert into public.town_gives (week, user_id, item, name, n, at) values (p_week, p_user, g.item, left(p_name, 40), k, now())
                on conflict (week, user_id, item) do update set n = public.town_gives.n + k, name = excluded.name, at = now();
            used := used || jsonb_build_object(g.item, k);
        end if;
    end loop;
    update public.town_gives set name = left(p_name, 40) where week = p_week and user_id = p_user and name <> left(p_name, 40);
    return jsonb_build_object('used', used, 'rows', public.town_look(p_week));
end $$;
revoke all on function public.town_give(uuid, text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.town_give(uuid, text, text, jsonb, jsonb) to service_role;
-- ================================================================ the post box: gifts and swaps between friends (0.48)
-- (a block of its own, safe to run again: it adds tables and functions and changes nothing above.)
-- A player lays down cards, fish and materials for a friend (js/game/trade.js swap*, server/play.js swapStep): they leave
-- the sender's save with the move that sends them and are held here (give) until the friend accepts (they go to the
-- friend's save with the move that accepts), declines, the sender takes them back, or days pass: then they are owed back
-- to the sender through market_owed (what: swapBack, declined, expired). What was asked (ask: copies, to show) leaves the
-- taker's save with the move that accepts; as it was then (took), it is owed to the sender (what: swap or gift, and heart).
--
-- Nothing is given twice or lost when a request fails: an offer counts as sent only once its sender's save, written after
-- it (rev > sent_rev), names it in swap.sent (live; otherwise void: the save kept its things), and as taken only once the
-- taker's save, written after the accept (rev > took_rev), names it in swap.took (done; otherwise open again). swap_settle
-- decides both; the "play" function calls it after a request with a post box move, and before each look at the post box.
-- state: open; accepted (its taker's save not known to be written yet); done; void (never sent); cancelled; declined;
-- expired; gone (its sender started over: nothing given back).
create table if not exists public.swap_offers (
    id          bigserial primary key,
    sender      uuid not null references auth.users (id) on delete cascade,
    sender_name text not null check (char_length(sender_name) <= 40),
    taker       uuid not null references auth.users (id) on delete cascade,
    taker_name  text not null check (char_length(taker_name) <= 40),
    kind        text not null check (kind in ('gift', 'swap')),
    give        jsonb not null,
    ask         jsonb not null,
    took        jsonb,
    state       text not null default 'open' check (state in ('open', 'accepted', 'done', 'void', 'cancelled', 'declined', 'expired', 'gone')),
    live        boolean not null default false,
    sent_rev    bigint not null,
    took_rev    bigint,
    heart       boolean not null default false,
    at          timestamptz not null,
    ends_at     timestamptz not null,
    check (sender <> taker)
);
create index if not exists swap_offers_sender on public.swap_offers (sender, state);
create index if not exists swap_offers_taker on public.swap_offers (taker, state);
-- The first gift of a day between two players gives both a heart: one row a pair a day (a < b), naming the offer.
create table if not exists public.swap_hearts (
    a     uuid not null references auth.users (id) on delete cascade,
    b     uuid not null references auth.users (id) on delete cascade,
    day   text not null check (day ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
    offer bigint not null,
    primary key (a, b, day)
);
alter table public.swap_offers enable row level security;
alter table public.swap_hearts enable row level security;
revoke all on public.swap_offers, public.swap_hearts from anon, authenticated;
grant select, insert, update, delete on public.swap_offers, public.swap_hearts to service_role;
grant usage, select on sequence public.swap_offers_id_seq to service_role;

-- One side of an offer ({ cards: [card], stacks: { id: n } }) as market_owed's cards: its cards, then { id, count } a stack;
-- its first thing's id; how many things.
create or replace function public.swap_things(p_side jsonb) returns jsonb language sql immutable as $$
    select coalesce(p_side->'cards', '[]'::jsonb) || coalesce((select jsonb_agg(jsonb_build_object('id', e.key, 'count', (e.value)::int))
        from jsonb_each(coalesce(p_side->'stacks', '{}'::jsonb)) e), '[]'::jsonb);
$$;
create or replace function public.swap_first(p_side jsonb) returns text language sql immutable as $$
    select coalesce(p_side->'cards'->0->>'id', (select e.key from jsonb_each(coalesce(p_side->'stacks', '{}'::jsonb)) e limit 1), 'gift');
$$;
create or replace function public.swap_count(p_side jsonb) returns int language sql immutable as $$
    select coalesce(jsonb_array_length(p_side->'cards'), 0) + coalesce((select sum((e.value)::int) from jsonb_each(coalesce(p_side->'stacks', '{}'::jsonb)) e), 0)::int;
$$;

-- Whether an offer is on its way to its taker: 'live', 'void' (its sender's save was written without it: marked so) or
-- 'wait' (not known yet). The offer's row is to be locked by the caller.
create or replace function public.swap_live(p_id bigint) returns text
language plpgsql security definer set search_path = public as $$
declare
    v public.swap_offers%rowtype;
    s_rev bigint;
    s_data jsonb;
begin
    select * into v from public.swap_offers where id = p_id;
    if not found then return 'void'; end if;
    if v.live then return 'live'; end if;
    select rev, data into s_rev, s_data from public.saves where user_id = v.sender;
    if s_rev is null or s_rev <= v.sent_rev then return 'wait'; end if;
    if coalesce(s_data->'swap'->'sent', '[]'::jsonb) @> to_jsonb(v.id) then
        update public.swap_offers set live = true where id = p_id;
        return 'live';
    end if;
    update public.swap_offers set state = 'void' where id = p_id and state = 'open';
    return 'void';
end $$;

-- What an offer held, owed back to its sender (p_what: swapBack, declined, expired).
create or replace function public.swap_back(p_id bigint, p_what text, p_now timestamptz) returns void
language plpgsql security definer set search_path = public as $$
declare
    v public.swap_offers%rowtype;
begin
    select * into v from public.swap_offers where id = p_id;
    insert into public.market_owed (player, cards, what, item, count, back, at)
        values (v.sender, public.swap_things(v.give), p_what, public.swap_first(v.give), greatest(1, public.swap_count(v.give)), true, p_now);
end $$;

-- The friends to pick from: players with a confirmed email (only they are seen) seen since p_since, the latest first:
-- [{ user, name, seed, xp, kept }] (name: the one they chose, or null; kept: the parts kept from before the levels moved,
-- js/game/player.js keptOf, since 0.48.38: a level-10 player who kept the Market is a friend too).
create or replace function public.swap_players(p_since timestamptz, p_n int) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_object('user', p.user_id, 'name', s.data->'profile'->>'name', 'seed', s.data->'seed', 'xp', s.data->'player'->'xp',
        'kept', coalesce(s.data->'player'->'kept', '[]'::jsonb)) order by p.seen_at desc), '[]'::jsonb)
    from (select user_id, seen_at from public.players_seen where seen_at >= p_since order by seen_at desc limit p_n) p
    join public.saves s on s.user_id = p.user_id;
$$;

-- A player's save as it is, its cards from their rows (not locked: only looked at, for what a friend could ask for):
-- { data, cards } (cards null: the save holds them itself), or null.
create or replace function public.swap_held(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('data', s.data, 'cards', case when s.data ? 'cards' then null
        else (select coalesce(jsonb_object_agg(c.uid, c.card), '{}'::jsonb) from public.save_cards c where c.user_id = p_user) end)
    from public.saves s where s.user_id = p_user;
$$;

-- An offer sent (its sender's request holds their save, read at rev p_rev): { id }, or { why } when they sent p_per_day
-- today already (taken back and never sent ones do not count) or have p_open waiting.
create or replace function public.swap_add(p_sender uuid, p_sender_name text, p_taker uuid, p_taker_name text, p_kind text, p_give jsonb, p_ask jsonb,
    p_rev bigint, p_now timestamptz, p_ends timestamptz, p_day_start timestamptz, p_per_day int, p_open int) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    new_id bigint;
begin
    if p_sender = p_taker then return jsonb_build_object('why', 'That is you.'); end if;
    perform pg_advisory_xact_lock(hashtext('swap:' || p_sender::text));
    if (select count(*) from public.swap_offers where sender = p_sender and at >= p_day_start and state not in ('void', 'cancelled')) >= p_per_day then
        return jsonb_build_object('why', 'You have sent ' || p_per_day || ' today. More tomorrow.');
    end if;
    if (select count(*) from public.swap_offers where sender = p_sender and state in ('open', 'accepted')) >= p_open then
        return jsonb_build_object('why', 'You have ' || p_open || ' offers waiting already.');
    end if;
    insert into public.swap_offers (sender, sender_name, taker, taker_name, kind, give, ask, sent_rev, at, ends_at)
        values (p_sender, left(p_sender_name, 40), p_taker, left(p_taker_name, 40), p_kind, p_give, p_ask, p_rev, p_now, p_ends)
        returning id into new_id;
    return jsonb_build_object('id', new_id);
end $$;

-- An offer by its id: { id, from, to, fromName, toName, kind, give, ask, state, live }, or null.
create or replace function public.swap_get(p_id bigint) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('id', id, 'from', sender, 'to', taker, 'fromName', sender_name, 'toName', taker_name, 'kind', kind, 'give', give, 'ask', ask, 'state', state, 'live', live)
    from public.swap_offers where id = p_id;
$$;

-- Accepting (its taker's request holds their save, read at rev p_rev; p_took: what they give, as it is now): the offer is
-- theirs till their save is written (accepted). A gift, the first of the day p_day between the two: a heart.
-- { heart }, or { why }.
create or replace function public.swap_accept(p_id bigint, p_user uuid, p_rev bigint, p_now timestamptz, p_day text, p_took jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v public.swap_offers%rowtype;
    on_ text;
    hearted boolean := false;
begin
    select * into v from public.swap_offers where id = p_id for update;
    if not found or v.taker <> p_user or v.state <> 'open' or v.ends_at <= p_now then return jsonb_build_object('why', 'That offer is gone.'); end if;
    on_ := public.swap_live(p_id);
    if on_ = 'void' then return jsonb_build_object('why', 'That offer is gone.'); end if;
    if on_ = 'wait' then return jsonb_build_object('why', 'That offer is still on its way. Try again in a moment.'); end if;
    if v.kind = 'gift' then
        insert into public.swap_hearts (a, b, day, offer) values (least(v.sender, v.taker), greatest(v.sender, v.taker), p_day, v.id) on conflict do nothing;
        hearted := found;
    end if;
    update public.swap_offers set state = 'accepted', took_rev = p_rev, took = coalesce(p_took, '{}'::jsonb), heart = hearted where id = p_id;
    return jsonb_build_object('heart', hearted);
end $$;

-- Taken back by its sender (p_how 'cancel') or declined by its taker ('decline'), while it waits: what it held is owed
-- back to its sender. { ok } or { why }.
create or replace function public.swap_end(p_id bigint, p_user uuid, p_how text, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v public.swap_offers%rowtype;
    on_ text;
begin
    select * into v from public.swap_offers where id = p_id for update;
    if not found or v.state <> 'open' then return jsonb_build_object('why', 'That offer was answered already.'); end if;
    if (case when p_how = 'cancel' then v.sender else v.taker end) <> p_user then return jsonb_build_object('why', 'That offer is not yours.'); end if;
    on_ := public.swap_live(p_id);
    if on_ = 'void' then return jsonb_build_object('why', 'That offer is gone.'); end if;
    if on_ = 'wait' then return jsonb_build_object('why', 'That offer is still on its way. Try again in a moment.'); end if;
    update public.swap_offers set state = case when p_how = 'cancel' then 'cancelled' else 'declined' end where id = p_id;
    perform public.swap_back(p_id, case when p_how = 'cancel' then 'swapBack' else 'declined' end, p_now);
    return jsonb_build_object('ok', true);
end $$;

-- Settles the offers of a player, sent or come, by what the saves say once written (see above): sent ones on their way
-- (or never sent), those not answered in time back to their senders, accepted ones done (the taker's cards to the
-- sender, with a heart when there was one; the ledger follows both ways) or waiting again. Returns how many changed.
create or replace function public.swap_settle(p_user uuid, p_now timestamptz) returns int
language plpgsql security definer set search_path = public as $$
declare
    v public.swap_offers%rowtype;
    t_rev bigint;
    t_data jsonb;
    k int := 0;
begin
    for v in select * from public.swap_offers where (sender = p_user or taker = p_user)
        and (state = 'accepted' or (state = 'open' and (not live or ends_at <= p_now))) order by id for update skip locked loop
        if v.state = 'open' then
            if public.swap_live(v.id) <> 'live' then continue; end if;
            if v.ends_at <= p_now then
                update public.swap_offers set state = 'expired' where id = v.id;
                perform public.swap_back(v.id, 'expired', p_now);
            end if;
            k := k + 1;
            continue;
        end if;
        select rev, data into t_rev, t_data from public.saves where user_id = v.taker;
        if t_rev is null or t_rev <= v.took_rev then continue; end if;
        k := k + 1;
        if coalesce(t_data->'swap'->'took', '[]'::jsonb) @> to_jsonb(v.id) then
            update public.swap_offers set state = 'done' where id = v.id;
            update public.cards c set owner = v.taker from jsonb_array_elements(coalesce(v.give->'cards', '[]'::jsonb)) e
                where c.card_id = public.market_count(e.value) and c.n = (e.value->>'n')::bigint;
            update public.cards c set owner = v.sender from jsonb_array_elements(coalesce(v.took->'cards', '[]'::jsonb)) e
                where c.card_id = public.market_count(e.value) and c.n = (e.value->>'n')::bigint;
            insert into public.market_owed (player, cards, what, item, count, at)
                values (v.sender, public.swap_things(v.took), v.kind, public.swap_first(v.took), greatest(1, public.swap_count(v.took)), p_now);
            if v.heart then
                insert into public.market_owed (player, what, item, count, at) values (v.sender, 'heart', 'heart', 1, p_now);
            end if;
        else
            update public.swap_offers set state = 'open', took_rev = null, took = null, heart = false where id = v.id;
            delete from public.swap_hearts where offer = v.id;
        end if;
    end loop;
    return k;
end $$;

-- The post box as a player sees it: { in: offers come to them and waiting, out: theirs waiting (open or accepted),
-- today: how many they sent today (from p_day_start) that count }. Times in ms.
create or replace function public.swap_list(p_user uuid, p_now timestamptz, p_day_start timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object(
        'in', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'from', o.sender_name, 'kind', o.kind, 'give', o.give, 'ask', o.ask,
                'at', floor(extract(epoch from o.at) * 1000)::bigint, 'ends', floor(extract(epoch from o.ends_at) * 1000)::bigint) order by o.id desc)
            from (select * from public.swap_offers where taker = p_user and state = 'open' and live and ends_at > p_now order by id desc limit 50) o), '[]'::jsonb),
        'out', coalesce((select jsonb_agg(jsonb_build_object('id', o.id, 'to', o.taker_name, 'kind', o.kind, 'give', o.give, 'ask', o.ask, 'state', o.state, 'live', o.live,
                'at', floor(extract(epoch from o.at) * 1000)::bigint, 'ends', floor(extract(epoch from o.ends_at) * 1000)::bigint) order by o.id desc)
            from (select * from public.swap_offers where sender = p_user and state in ('open', 'accepted') order by id desc limit 50) o), '[]'::jsonb),
        'today', (select count(*) from public.swap_offers where sender = p_user and at >= p_day_start and state not in ('void', 'cancelled')));
$$;

-- Starting over: the player's offers still open are gone with the old game (nothing given back). Returns how many.
create or replace function public.swap_forget(p_user uuid) returns int
language plpgsql security definer set search_path = public as $$
declare
    k int;
begin
    update public.swap_offers set state = 'gone' where sender = p_user and state = 'open';
    get diagnostics k = row_count;
    return k;
end $$;

revoke all on function public.swap_things(jsonb), public.swap_first(jsonb), public.swap_count(jsonb), public.swap_live(bigint), public.swap_back(bigint, text, timestamptz),
    public.swap_players(timestamptz, int), public.swap_held(uuid),
    public.swap_add(uuid, text, uuid, text, text, jsonb, jsonb, bigint, timestamptz, timestamptz, timestamptz, int, int), public.swap_get(bigint),
    public.swap_accept(bigint, uuid, bigint, timestamptz, text, jsonb), public.swap_end(bigint, uuid, text, timestamptz), public.swap_settle(uuid, timestamptz),
    public.swap_list(uuid, timestamptz, timestamptz), public.swap_forget(uuid) from public, anon, authenticated;
grant execute on function public.swap_players(timestamptz, int), public.swap_held(uuid),
    public.swap_add(uuid, text, uuid, text, text, jsonb, jsonb, bigint, timestamptz, timestamptz, timestamptz, int, int), public.swap_get(bigint),
    public.swap_accept(bigint, uuid, bigint, timestamptz, text, jsonb), public.swap_end(bigint, uuid, text, timestamptz), public.swap_settle(uuid, timestamptz),
    public.swap_list(uuid, timestamptz, timestamptz), public.swap_forget(uuid) to service_role;
-- ---------------------------------------------------------------- the Giant: a weekly boss everybody wears down
-- (js/game/giant.js; safe to run again.) One Giant a week ('YYYY-MM-DD', its Monday, UTC): giant_weeks keeps its whole
-- health (set by the server at the week's first swing), the health taken by everybody, and when it fell. giant_hits:
-- each player's health taken that week, their name then, and how many swings. Written and read only by the "play"
-- function; weeks older than it keeps are deleted as hits come.
create table if not exists public.giant_weeks (
    week    text primary key check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),
    hp      bigint not null check (hp > 0),
    dealt   bigint not null default 0 check (dealt >= 0),
    fell_at timestamptz
);
alter table public.giant_weeks enable row level security;
revoke all on public.giant_weeks from anon, authenticated;
grant select, insert, update, delete on public.giant_weeks to service_role;

create table if not exists public.giant_hits (
    week    text not null references public.giant_weeks (week) on delete cascade,
    user_id uuid not null references auth.users (id) on delete cascade,
    name    text not null default '',
    n       bigint not null default 0 check (n >= 0),
    swings  int not null default 0,
    primary key (week, user_id)
);
alter table public.giant_hits enable row level security;
revoke all on public.giant_hits from anon, authenticated;
grant select, insert, update, delete on public.giant_hits to service_role;

-- p_n health off the week's Giant by a player (the week made with p_hp health if it is its first swing): only as much
-- as it still has, none once it fell. Returns { dealt (all taken now), used (this hit's), fell (this hit felled it), hp }.
create or replace function public.giant_hit(p_user uuid, p_week text, p_name text, p_n bigint, p_hp bigint, p_now timestamptz, p_oldest text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    d bigint;
    whole bigint;                -- (not `hp`: giant_weeks has a column of that name, and Postgres will not guess which)
    f timestamptz;
    u bigint;
begin
    if p_n < 0 or p_hp < 1 or p_week !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'giant_hit: not a hit';
    end if;
    delete from public.giant_weeks where week < p_oldest;
    insert into public.giant_weeks (week, hp) values (p_week, p_hp) on conflict (week) do nothing;
    select w.dealt, w.hp, w.fell_at into d, whole, f from public.giant_weeks w where w.week = p_week for update;
    u := case when f is null then greatest(0, least(p_n, whole - d)) else 0 end;
    update public.giant_weeks set dealt = d + u, fell_at = case when f is null and d + u >= whole then p_now else f end where week = p_week;
    insert into public.giant_hits (week, user_id, name, n, swings) values (p_week, p_user, left(coalesce(p_name, ''), 40), u, 1)
        on conflict (week, user_id) do update set n = public.giant_hits.n + u, swings = public.giant_hits.swings + 1, name = excluded.name;
    return jsonb_build_object('dealt', d + u, 'used', u, 'fell', f is null and d + u >= whole, 'hp', whole);
end $$;
revoke all on function public.giant_hit(uuid, text, text, bigint, bigint, timestamptz, text) from public, anon, authenticated;
grant execute on function public.giant_hit(uuid, text, text, bigint, bigint, timestamptz, text) to service_role;

-- A week's Giant in one answer: { hp (null before its first swing), dealt, fell (ms, or null), before (players who swung at
-- the week p_prev's), by: [[user, name, n], ...] the most first }.
create or replace function public.giant_look(p_week text, p_prev text) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object(
        'hp', (select w.hp from public.giant_weeks w where w.week = p_week),
        'dealt', coalesce((select w.dealt from public.giant_weeks w where w.week = p_week), 0),
        'fell', (select floor(extract(epoch from w.fell_at) * 1000)::bigint from public.giant_weeks w where w.week = p_week),
        'before', (select count(*) from public.giant_hits h where h.week = p_prev),
        'by', coalesce((select jsonb_agg(jsonb_build_array(h.user_id, h.name, h.n) order by h.n desc) from public.giant_hits h where h.week = p_week), '[]'::jsonb));
$$;
revoke all on function public.giant_look(text, text) from public, anon, authenticated;
grant execute on function public.giant_look(text, text) to service_role;

-- ---------------------------------------------------------------- market fee 1% (0.47.x)
-- The Market keeps a fee of every sale (T.trade.fee, js/data/tuning/market.js: 1%): its seller is owed the price less
-- floor(price x 1%), so none under 100 coins (js/game/trade.js feeOf), of each card sold at the Auction House (bought now, or won
-- in an auction) and of each piece sold at the Bazaar to a waiting sell offer. (A seller who sells at once at the
-- Bazaar is paid by the move itself, which takes the same fee: js/game/ops.js bazaarSell, bazaarOrder.) The three
-- functions that owe a seller coins are made again below, as above but for the fee. Safe to run again.
-- (Keep the 1 here the same as T.trade.fee: tests/balance-1224.test.js reads it.)
create or replace function public.market_fee(p_price bigint) returns bigint
language sql immutable set search_path = public as $$
    select case when p_price is null or p_price <= 0 then 0 else floor(p_price::numeric * 1 / 100)::bigint end;
$$;
revoke all on function public.market_fee(bigint) from public, anon, authenticated;
grant execute on function public.market_fee(bigint) to service_role;

create or replace function public.market_buy(p_id bigint, p_buyer uuid, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
begin
    update public.market_listings set state = 'sold', buyer = p_buyer, sold_at = p_now
        where id = p_id and state = 'open' and not auction and ends_at > p_now and seller <> p_buyer
        returning * into v;
    if not found then return null; end if;
    update public.cards set owner = p_buyer where card_id = v.count and n = v.n;
    insert into public.market_owed (player, coins, what, item, n, listing, at) values (v.seller, v.price - public.market_fee(v.price), 'sold', v.card_id, v.n, v.id, p_now);
    insert into public.market_sales (item, price, at, listing) values (v.card_id, v.price, p_now, v.id);
    return jsonb_build_object('id', v.id, 'card', v.card, 'price', v.price, 'seller', v.seller);
end $$;

create or replace function public.market_sweep(p_now timestamptz) returns int
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
    k int := 0;
begin
    -- (the Market switched off by the owner: its time stands, nothing is settled. switch_admin gives the listings
    -- the time back when it is on again)
    if exists (select 1 from public.switches where id = 'market' and off) then return 0; end if;
    for v in select * from public.market_listings where state = 'open' and ends_at <= p_now order by id limit 200 for update skip locked loop
        k := k + 1;
        if v.auction and v.bidder is not null then
            update public.market_listings set state = 'won', buyer = v.bidder, sold_at = p_now where id = v.id;
            update public.cards set owner = v.bidder where card_id = v.count and n = v.n;
            insert into public.market_owed (player, cards, what, item, n, bid_of, at) values (v.bidder, jsonb_build_array(v.card), 'won', v.card_id, v.n, v.id, p_now);
            insert into public.market_owed (player, coins, what, item, n, listing, at) values (v.seller, v.bid - public.market_fee(v.bid), 'sold', v.card_id, v.n, v.id, p_now);
            insert into public.market_sales (item, price, at, listing) values (v.card_id, v.bid, p_now, v.id);
        else
            update public.market_listings set state = 'back' where id = v.id;
            insert into public.market_owed (player, cards, what, item, n, listing, back, at) values (v.seller, jsonb_build_array(v.card), 'back', v.card_id, v.n, v.id, true, p_now);
        end if;
    end loop;
    return k;
end $$;

create or replace function public.bazaar_trade(p_user uuid, p_name text, p_item text, p_side text, p_price bigint, p_qty int, p_cards jsonb, p_budget bigint, p_rest boolean, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
-- (fish and materials are counts since 0.43.0: an order holds how many are left (left_n), a fill moves one,
-- and no card or ledger row goes with it. p_cards is no longer read: kept so the call keeps its shape.)
declare
    o public.market_orders%rowtype;
    want int := p_qty;
    budget bigint := coalesce(p_budget, 9223372036854775807);
    fills jsonb := '[]'::jsonb;
    got int;
    new_id bigint := null;
begin
    if p_side not in ('buy', 'sell') then raise exception 'side'; end if;
    if want is null or want < 1 then raise exception 'bazaar_trade: how many'; end if;
    for o in select * from public.market_orders
        where state = 'open' and item = p_item and player <> p_user and side <> p_side
          and (case when p_side = 'buy' then price <= p_price else price >= p_price end)
        order by (case when p_side = 'buy' then price else -price end), id
        for update
    loop
        exit when want <= 0 or (p_side = 'buy' and budget < o.price);
        got := 0;
        while want > 0 and o.left_n > 0 and (p_side = 'sell' or budget >= o.price) loop
            fills := fills || jsonb_build_array(jsonb_build_object('price', o.price));
            if p_side = 'buy' then budget := budget - o.price; end if;
            insert into public.market_sales (item, price, at) values (p_item, o.price, p_now);
            o.left_n := o.left_n - 1;
            want := want - 1;
            got := got + 1;
        end loop;
        if got > 0 then
            update public.market_orders set left_n = o.left_n, state = case when o.left_n = 0 then 'done' else 'open' end where id = o.id;
            if p_side = 'buy' then
                -- (the seller of each piece is owed its price less the Market's fee)
                insert into public.market_owed (player, coins, what, item, count, at) values (o.player, got * (o.price - public.market_fee(o.price)), 'bzSold', p_item, got, p_now);
            else
                insert into public.market_owed (player, cards, what, item, count, at) values (o.player, '[]'::jsonb, 'bzBought', p_item, got, p_now);
            end if;
        end if;
    end loop;
    if p_rest and want > 0 then
        insert into public.market_orders (player, name, side, item, price, qty, left_n, cards, at)
            values (p_user, left(p_name, 40), p_side, p_item, p_price, want, want, '[]'::jsonb, p_now)
            returning id into new_id;
    end if;
    return jsonb_build_object('id', new_id, 'fills', fills, 'left', case when p_rest then want else 0 end);
end $$;

-- ---------------------------------------------------------------- helpers lent to friends (I19)
-- (js/game/lend.js, server/lend.js; safe to run again. Run it before switching `lend` on on the stats page: it starts off.)
-- A player lends one creature to their friends as their helper. One row a player who ever lent one (a confirmed email's
-- only), written by the "play" function: `helper`, what friends see of it ({ uid, e, b, cards: { uid: card } }; null: none
-- lent now), under the player's handle (js/game/trade.js friendHandle: never their id). A friend's Cave fight with it reads
-- the owner's cards as they are then (save_cards), only while they are still the owner's. Each fight won with it is counted:
-- `wins` of the week `week` (up to the weekly cap), `total` of all time, `by_names` the friends of the week (the last five).
-- The owner's save is paid what it was not paid of `total` yet (js/game/ops.js lendPaid), by letter. Players never read it.
create table if not exists public.lend_helpers (
    user_id    uuid primary key references auth.users (id) on delete cascade,
    handle     text not null check (handle ~ '^[0-9a-z]{2,16}$'),
    name       text not null default '' check (char_length(name) <= 40),
    helper     jsonb check (helper is null or pg_column_size(helper) <= 16384),
    week       text not null default '',
    wins       int not null default 0 check (wins >= 0),
    total      bigint not null default 0 check (total >= 0),
    by_names   jsonb not null default '[]'::jsonb,
    changed_at timestamptz not null default now()
);
create index if not exists lend_helpers_handle on public.lend_helpers (handle);
alter table public.lend_helpers enable row level security;
revoke all on public.lend_helpers from anon, authenticated;
grant select, insert, update, delete on public.lend_helpers to service_role;

-- What friends see of a player's helper (p_helper null: none lent now). Its counts stay as they were.
create or replace function public.lend_set(p_user uuid, p_handle text, p_name text, p_helper jsonb, p_now timestamptz) returns void
language sql security definer set search_path = public as $$
    insert into public.lend_helpers (user_id, handle, name, helper, changed_at)
        values (p_user, p_handle, left(coalesce(p_name, ''), 40), p_helper, p_now)
    on conflict (user_id) do update set handle = excluded.handle, name = excluded.name, helper = excluded.helper, changed_at = excluded.changed_at;
$$;

-- The helpers lent now by players seen since p_since (their page asked, or their helper changed), the latest first, p_n at
-- most: [{ user, handle, name, helper, week, wins }].
create or replace function public.lend_list(p_since timestamptz, p_n int) returns jsonb
language sql stable security definer set search_path = public as $$
    with x as (
        select l.user_id, l.handle, l.name, l.helper, l.week, l.wins, greatest(l.changed_at, coalesce(p.seen_at, l.changed_at)) as at
        from public.lend_helpers l left join public.players_seen p on p.user_id = l.user_id
        where l.helper is not null
    ), y as (select * from x where at >= p_since order by at desc limit greatest(0, least(p_n, 200)))
    select coalesce(jsonb_agg(jsonb_build_object('user', user_id, 'handle', handle, 'name', name, 'helper', helper, 'week', week, 'wins', wins) order by at desc), '[]'::jsonb) from y;
$$;

-- One helper lent now, by its owner's handle (seen since p_since), with the owner's cards of it as they are now (those
-- still theirs: their save_cards rows, packed, or the save's own when it still holds its cards: `packed` says which):
-- { user, name, helper, cards: { uid: card }, packed }, or null.
create or replace function public.lend_get(p_handle text, p_since timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('user', l.user_id, 'name', l.name, 'helper', l.helper, 'packed', not (s.data ? 'cards'), 'cards',
        case when s.data ? 'cards'
            then (select coalesce(jsonb_object_agg(k.key, k.value), '{}'::jsonb) from jsonb_each(s.data->'cards') k
                  where k.key in (l.helper->>'uid', l.helper->>'e', l.helper->>'b'))
            else (select coalesce(jsonb_object_agg(c.uid, c.card), '{}'::jsonb) from public.save_cards c
                  where c.user_id = l.user_id and c.uid in (l.helper->>'uid', l.helper->>'e', l.helper->>'b')) end)
    from public.lend_helpers l
    join public.saves s on s.user_id = l.user_id
    left join public.players_seen p on p.user_id = l.user_id
    where l.handle = p_handle and l.helper is not null and greatest(l.changed_at, coalesce(p.seen_at, l.changed_at)) >= p_since
    order by l.changed_at desc limit 1;
$$;

-- A Cave fight won with the helper of the player whose handle is p_handle, by the player p_from (never its owner): counted
-- unless its week ('YYYY-MM-DD', its Monday) has p_most already. True when it was counted.
create or replace function public.lend_win(p_handle text, p_from uuid, p_from_name text, p_week text, p_most int) returns boolean
language plpgsql security definer set search_path = public as $$
declare
    r public.lend_helpers%rowtype;
    nm text := left(coalesce(p_from_name, ''), 40);
    names jsonb;
begin
    if p_week !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'lend_win: not a week'; end if;
    select * into r from public.lend_helpers where handle = p_handle order by changed_at desc limit 1 for update;
    if not found or r.user_id = p_from then return false; end if;
    if r.week = p_week and r.wins >= p_most then return false; end if;
    names := case when r.week = p_week then r.by_names else '[]'::jsonb end;
    if nm <> '' then
        names := (select coalesce(jsonb_agg(e.value order by e.ord), '[]'::jsonb) from jsonb_array_elements(names) with ordinality e(value, ord)
                  where e.value <> to_jsonb(nm)) || jsonb_build_array(nm);
        names := (select coalesce(jsonb_agg(e.value order by e.ord), '[]'::jsonb) from jsonb_array_elements(names) with ordinality e(value, ord)
                  where e.ord > jsonb_array_length(names) - 5);
    end if;
    update public.lend_helpers
        set wins = case when r.week = p_week then r.wins + 1 else 1 end, week = p_week, total = r.total + 1, by_names = names
        where user_id = r.user_id;
    return true;
end $$;

-- What a player's helper won for friends: { total (all time), week, wins (of that week), by (its friends' names), id (the
-- creature lent now, or null) }; nothing yet: all 0.
create or replace function public.lend_mine(p_user uuid) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(
        (select jsonb_build_object('total', l.total, 'week', l.week, 'wins', l.wins, 'by', l.by_names, 'id', l.helper->'cards'->(l.helper->>'uid')->>'id')
         from public.lend_helpers l where l.user_id = p_user),
        jsonb_build_object('total', 0, 'week', '', 'wins', 0, 'by', '[]'::jsonb, 'id', null));
$$;
revoke all on function public.lend_set(uuid, text, text, jsonb, timestamptz), public.lend_list(timestamptz, int), public.lend_get(text, timestamptz),
    public.lend_win(text, uuid, text, text, int), public.lend_mine(uuid) from public, anon, authenticated;
grant execute on function public.lend_set(uuid, text, text, jsonb, timestamptz), public.lend_list(timestamptz, int), public.lend_get(text, timestamptz),
    public.lend_win(text, uuid, text, text, int), public.lend_mine(uuid) to service_role;

-- ---------------------------------------------------------------- market fee at least 1 coin, prices from 2 (0.47.x)
-- The owner's word (2026-12-25, balance B25): the Market's fee of a sale is floor(price x 1%) as before, but at least 1
-- coin, so a piece of 2 to 199 coins pays 1, 200 to 299 pays 2, and so on (js/game/trade.js feeOf); and nothing is put
-- up for less than 2 coins (T.trade.least: the server's rules refuse it before it comes here, js/game/ops.js tradeList
-- and bazaarOrder). A sale at 1 coin (put up before) pays no fee, so its seller is never left with nothing. Only
-- market_fee is made again: market_buy, market_sweep and bazaar_trade (above) already take it off. Safe to run again.
-- (Keep the 1 here the same as T.trade.fee: tests/balance-1224.test.js reads it.)
create or replace function public.market_fee(p_price bigint) returns bigint
language sql immutable set search_path = public as $$
    select case when p_price is null or p_price <= 1 then 0 else greatest(1, floor(p_price::numeric * 1 / 100))::bigint end;
$$;
revoke all on function public.market_fee(bigint) from public, anon, authenticated;
grant execute on function public.market_fee(bigint) to service_role;

-- ================================================================ town buildings and the town hall's bingo
-- (a block of its own, safe to run again: it adds tables and functions and changes nothing above. Run it, then switch
-- "Town buildings" and "Town bingo" on on the stats page: both are off till then.)
--
-- town_built: a town project's building, built for good, for everybody, when everybody's gifts to it reached its last mark
-- (js/game/townbuilt.js: the "play" function writes it, town_build, and reads it every minute with the owner's pick,
-- town_now). The owner can build one, or take one down, for a test on the stats page (town_built_admin); one its project
-- finished (`week` said) is never taken down, only locked (the switches' row of its id: js/data/features.js LOCKS).
create table if not exists public.town_built (
    id   text primary key check (id ~ '^[a-z]{1,24}$'),                      -- (the project's id: js/data/tuning/town.js)
    week text not null default '' check (week = '' or week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),     -- (the week it was built: '' set by the owner)
    at   timestamptz not null default now()
);
alter table public.town_built enable row level security;
revoke all on public.town_built from anon, authenticated;
grant select, insert, update, delete on public.town_built to service_role;

-- Built for good (nothing if it already is). Returns every building's id.
create or replace function public.town_build(p_id text, p_week text) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    insert into public.town_built (id, week) values (p_id, coalesce(p_week, '')) on conflict (id) do nothing;
    return (select coalesce(jsonb_agg(id order by id), '[]'::jsonb) from public.town_built);
end $$;
revoke all on function public.town_build(text, text) from public, anon, authenticated;
grant execute on function public.town_build(text, text) to service_role;

-- (2026-12-31) town_gives_old: the gifts to a project whose building the owner took down, kept on record (rule 14: no
-- player's gift is ever deleted), no longer counted; `gone`: when it was taken down.
create table if not exists public.town_gives_old (
    week    text not null,
    user_id uuid not null references auth.users (id) on delete cascade,
    item    text not null,
    name    text not null default '',
    n       int not null default 0,
    at      timestamptz not null,
    gone    timestamptz not null default now(),
    primary key (week, user_id, item, gone)
);
alter table public.town_gives_old enable row level security;
revoke all on public.town_gives_old from anon, authenticated;
grant select, insert, update, delete on public.town_gives_old to service_role;

-- The owner's: p_id null lists them; else builds that one (p_built true) or takes it down. Only one built here is taken
-- down (`week` ''): one its project finished stands for good (the owner, 2026-12-31: it is locked instead, the switches'
-- row of its id). Taken down, its project starts again from nothing: what was given to it moves to town_gives_old (else
-- its last mark, reached, would build it again at once). Null for anybody but an owner.
create or replace function public.town_built_admin(p_user uuid, p_id text, p_built boolean, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    if not exists (select 1 from public.owners where user_id = p_user) then return null; end if;
    if p_id is not null and coalesce(p_built, false) then
        insert into public.town_built (id, week, at) values (p_id, '', p_now) on conflict (id) do nothing;
    elsif p_id is not null then
        delete from public.town_built where id = p_id and week = '';
        if found then
            with moved as (delete from public.town_gives where week = p_id returning week, user_id, item, name, n, at)
            insert into public.town_gives_old as o (week, user_id, item, name, n, at, gone)
                select week, user_id, item, name, n, at, p_now from moved
                on conflict (week, user_id, item, gone) do update set n = o.n + excluded.n;
        end if;
    end if;
    return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'week', week, 'at', at) order by id), '[]'::jsonb) from public.town_built);
end $$;
revoke all on function public.town_built_admin(uuid, text, boolean, timestamptz) from public, anon, authenticated;
grant execute on function public.town_built_admin(uuid, text, boolean, timestamptz) to service_role;

-- (0.48.36) town_pick: the project the owner put on the lot (the stats page), one row or none. The lot works on it while
-- it is not built; else on the first not built, in order (js/game/town.js townCurrent).
create table if not exists public.town_pick (
    one boolean primary key default true check (one),
    id  text not null check (id ~ '^[a-z]{1,24}$'),                      -- (the project's id: js/data/tuning/town.js)
    at  timestamptz not null default now()
);
alter table public.town_pick enable row level security;
revoke all on public.town_pick from anon, authenticated;
grant select, insert, update, delete on public.town_pick to service_role;

-- What the "play" function reads every minute: { built: [ids], pick: id or null, begun: [ids] }. (0.48.48) `begun`: the
-- projects somebody gave to, built or not: a project begun keeps its place on the town hall's board till it is built
-- (js/game/town.js townPosted).
create or replace function public.town_now() returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object('built', (select coalesce(jsonb_agg(id order by id), '[]'::jsonb) from public.town_built),
        'pick', (select id from public.town_pick limit 1),
        'begun', (select coalesce(jsonb_agg(w order by w), '[]'::jsonb) from
            (select distinct g.week as w from public.town_gives g where g.week ~ '^[a-z]{1,24}$' and g.n > 0) b));
$$;
revoke all on function public.town_now() from public, anon, authenticated;
grant execute on function public.town_now() to service_role;

-- The owner's: p_id null tells the pick, '' takes it back (the first not built, in order), else puts that project on the
-- lot. { pick } for an owner; null for anybody else.
create or replace function public.town_pick_admin(p_user uuid, p_id text, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    if not exists (select 1 from public.owners where user_id = p_user) then return null; end if;
    if p_id = '' then
        delete from public.town_pick;
    elsif p_id is not null then
        if p_id !~ '^[a-z]{1,24}$' then raise exception 'town_pick_admin: no such project'; end if;
        insert into public.town_pick (one, id, at) values (true, p_id, p_now) on conflict (one) do update set id = excluded.id, at = excluded.at;
    end if;
    return jsonb_build_object('pick', (select id from public.town_pick limit 1));
end $$;
revoke all on function public.town_pick_admin(uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.town_pick_admin(uuid, text, timestamptz) to service_role;

-- bingo_done: the squares of a week's card (js/game/bingo.js) each player did: the first of a square (at) puts their face on
-- it (`name`, `look`, `hat`: as they were then). Written and read only by the "play" function.
create table if not exists public.bingo_done (
    week    text not null check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),     -- (the week's Monday: js/game/deep.js weekKey)
    square  int not null check (square between 0 and 15),
    user_id uuid not null references auth.users (id) on delete cascade,
    name    text not null default '' check (char_length(name) <= 40),
    look    text not null default '' check (char_length(look) <= 200),
    hat     text not null default '' check (char_length(hat) <= 40),
    at      timestamptz not null default clock_timestamp(),
    primary key (week, square, user_id)
);
alter table public.bingo_done enable row level security;
revoke all on public.bingo_done from anon, authenticated;
grant select, insert, update, delete on public.bingo_done to service_role;

-- A week's card, as [[square, user, name, look, hat, at (ms)], ...]: by square, its first first.
create or replace function public.bingo_look(p_week text) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_array(b.square, b.user_id, b.name, b.look, b.hat, floor(extract(epoch from b.at) * 1000)::bigint)
        order by b.square, b.at, b.user_id), '[]'::jsonb)
    from public.bingo_done b where b.week = p_week;
$$;
revoke all on function public.bingo_look(text) from public, anon, authenticated;
grant execute on function public.bingo_look(text) to service_role;

-- Squares a player did (each once: a square told again changes nothing, its first stays first). Returns bingo_look(p_week).
create or replace function public.bingo_do(p_user uuid, p_name text, p_look text, p_hat text, p_week text, p_squares int[]) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    if p_week !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or p_squares is null or cardinality(p_squares) > 16 then
        raise exception 'bingo_do: not a square';
    end if;
    insert into public.bingo_done (week, square, user_id, name, look, hat)
        select distinct p_week, q, p_user, left(coalesce(p_name, ''), 40), left(coalesce(p_look, ''), 200), left(coalesce(p_hat, ''), 40)
        from unnest(p_squares) as q where q between 0 and 15
        on conflict (week, square, user_id) do nothing;
    return public.bingo_look(p_week);
end $$;
revoke all on function public.bingo_do(uuid, text, text, text, text, int[]) from public, anon, authenticated;
grant execute on function public.bingo_do(uuid, text, text, text, text, int[]) to service_role;

-- ================================================================ Giant's Hollow: the Giant's own map (the switch 'hollow')
-- (a block of its own, safe to run again. Run it before switching 'hollow' on, on the stats page: till then the switch is
-- off and the Giant stands in the Forest, as before.) In the Hollow (js/game/giant.js):
--   swings together: a swing within T.giant.together.ms of another player's last swing at the same Giant hits harder. The
--     "play" function reads each player's last swing (giant_hits.at, noted by giant_hit) with giant_look.
--   the catapult, built together, a new one each week: giant_parts holds how many of a material each player gave a week (as
--     town_gives); giant_build adds a player's pieces, each row only up to what it still asks; giant_look also answers them
--     (`parts`), and giant_hit deletes the catapults of the weeks no longer kept, as it does the Giants.
-- giant_hit and giant_look are made again below as above, with those additions.
alter table public.giant_hits add column if not exists at timestamptz;

create table if not exists public.giant_parts (
    week    text not null check (week ~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'),     -- (the Giant's week: its Monday, js/game/deep.js weekKey)
    user_id uuid not null references auth.users (id) on delete cascade,
    item    text not null check (item ~ '^[a-z0-9_]{1,40}$'),
    name    text not null default '' check (char_length(name) <= 40),
    n       int not null default 0 check (n >= 0),
    at      timestamptz not null default now(),
    primary key (week, user_id, item)
);
alter table public.giant_parts enable row level security;
revoke all on public.giant_parts from anon, authenticated;
grant select, insert, update, delete on public.giant_parts to service_role;

-- A week's catapult, every player's pieces, as [[user, name, item, n], ...].
create or replace function public.giant_parts_look(p_week text) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_array(g.user_id, g.name, g.item, g.n) order by g.user_id, g.item), '[]'::jsonb)
    from public.giant_parts g where g.week = p_week and g.n > 0;
$$;
revoke all on function public.giant_parts_look(text) from public, anon, authenticated;
grant execute on function public.giant_parts_look(text) to service_role;

-- A player's pieces given to a week's catapult (p_gives: { item: n }), each only as many as its row still asks (p_caps:
-- { item: need }, from the server's rules): one at a time for a week (two players giving the last pieces at once cannot both
-- have them). Returns { used: { item: n }, rows: giant_parts_look(p_week) }.
create or replace function public.giant_build(p_user uuid, p_name text, p_week text, p_gives jsonb, p_caps jsonb) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    g record;
    had int;
    k int;
    used jsonb := '{}'::jsonb;
begin
    if p_week !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or jsonb_typeof(p_gives) <> 'object' or jsonb_typeof(p_caps) <> 'object' then
        raise exception 'giant_build: not a gift';
    end if;
    perform pg_advisory_xact_lock(hashtext('giant_build:' || p_week));
    for g in select key as item, value from jsonb_each(p_gives) loop
        if jsonb_typeof(g.value) <> 'number' or (g.value)::text !~ '^[0-9]{1,6}$' or not (p_caps ? g.item) then
            raise exception 'giant_build: not a gift';
        end if;
        select coalesce(sum(n), 0) into had from public.giant_parts where week = p_week and item = g.item;
        k := greatest(0, least((g.value)::text::int, (p_caps ->> g.item)::int - had));
        if k > 0 then
            insert into public.giant_parts (week, user_id, item, name, n, at) values (p_week, p_user, g.item, left(coalesce(p_name, ''), 40), k, now())
                on conflict (week, user_id, item) do update set n = public.giant_parts.n + k, name = excluded.name, at = now();
            used := used || jsonb_build_object(g.item, k);
        end if;
    end loop;
    update public.giant_parts set name = left(coalesce(p_name, ''), 40) where week = p_week and user_id = p_user and name <> left(coalesce(p_name, ''), 40);
    return jsonb_build_object('used', used, 'rows', public.giant_parts_look(p_week));
end $$;
revoke all on function public.giant_build(uuid, text, text, jsonb, jsonb) from public, anon, authenticated;
grant execute on function public.giant_build(uuid, text, text, jsonb, jsonb) to service_role;

-- As above (the Giant), and: the swing's time is noted (`at`), and the catapults of the weeks no longer kept go too.
create or replace function public.giant_hit(p_user uuid, p_week text, p_name text, p_n bigint, p_hp bigint, p_now timestamptz, p_oldest text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    d bigint;
    whole bigint;                -- (not `hp`: giant_weeks has a column of that name, and Postgres will not guess which)
    f timestamptz;
    u bigint;
begin
    if p_n < 0 or p_hp < 1 or p_week !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
        raise exception 'giant_hit: not a hit';
    end if;
    delete from public.giant_weeks where week < p_oldest;
    delete from public.giant_parts where week < p_oldest;
    insert into public.giant_weeks (week, hp) values (p_week, p_hp) on conflict (week) do nothing;
    select w.dealt, w.hp, w.fell_at into d, whole, f from public.giant_weeks w where w.week = p_week for update;
    u := case when f is null then greatest(0, least(p_n, whole - d)) else 0 end;
    update public.giant_weeks set dealt = d + u, fell_at = case when f is null and d + u >= whole then p_now else f end where week = p_week;
    insert into public.giant_hits (week, user_id, name, n, swings, at) values (p_week, p_user, left(coalesce(p_name, ''), 40), u, 1, p_now)
        on conflict (week, user_id) do update set n = public.giant_hits.n + u, swings = public.giant_hits.swings + 1, name = excluded.name, at = excluded.at;
    return jsonb_build_object('dealt', d + u, 'used', u, 'fell', f is null and d + u >= whole, 'hp', whole);
end $$;
revoke all on function public.giant_hit(uuid, text, text, bigint, bigint, timestamptz, text) from public, anon, authenticated;
grant execute on function public.giant_hit(uuid, text, text, bigint, bigint, timestamptz, text) to service_role;

-- As above (the Giant), and: each player's last swing (ms, or null) as the fourth of their `by` row, and the week's
-- catapult (`parts`: giant_parts_look).
create or replace function public.giant_look(p_week text, p_prev text) returns jsonb
language sql stable security definer set search_path = public as $$
    select jsonb_build_object(
        'hp', (select w.hp from public.giant_weeks w where w.week = p_week),
        'dealt', coalesce((select w.dealt from public.giant_weeks w where w.week = p_week), 0),
        'fell', (select floor(extract(epoch from w.fell_at) * 1000)::bigint from public.giant_weeks w where w.week = p_week),
        'before', (select count(*) from public.giant_hits h where h.week = p_prev),
        'by', coalesce((select jsonb_agg(jsonb_build_array(h.user_id, h.name, h.n, floor(extract(epoch from h.at) * 1000)::bigint) order by h.n desc)
            from public.giant_hits h where h.week = p_week), '[]'::jsonb),
        'parts', public.giant_parts_look(p_week));
$$;
revoke all on function public.giant_look(text, text) from public, anon, authenticated;
grant execute on function public.giant_look(text, text) to service_role;

-- ---------------------------------------------------------------- the Giant comes back (0.48.21)
-- No longer one a week: a Giant stands till it is felled, and the next comes a day after (js/game/giant.js giantLife). Each
-- keeps its row in giant_weeks (and its hits, its catapult) under the day it came, in `week` as before ('YYYY-MM-DD'; one
-- of the weeks before keeps its Monday). The server asks for the two newest: which stands now, when the next comes and how
-- much health it has are worked out from them. Safe to run again.
-- (0.48.23) The weekly Giants of before are marked, once (the column made, every row there then is one of them): the first
-- Giant after them starts afresh (js/game/giant.js startHp), not from how long a weekly one stood. A row made after has
-- weekly false.
do $$ begin
    if not exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'giant_weeks' and column_name = 'weekly') then
        alter table public.giant_weeks add column weekly boolean not null default false;
        update public.giant_weeks set weekly = true;
    end if;
end $$;
create or replace function public.giant_lives() returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_agg(jsonb_build_object('week', w.week, 'hp', w.hp, 'dealt', w.dealt,
        'fell', floor(extract(epoch from w.fell_at) * 1000)::bigint, 'weekly', w.weekly) order by w.week desc), '[]'::jsonb)
    from (select g.week, g.hp, g.dealt, g.fell_at, g.weekly from public.giant_weeks g order by g.week desc limit 2) w;
$$;
revoke all on function public.giant_lives() from public, anon, authenticated;
grant execute on function public.giant_lives() to service_role;
