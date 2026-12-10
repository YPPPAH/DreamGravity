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
create policy "own save: read" on public.saves for select to authenticated using (auth.uid() = user_id);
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
grant select on public.serials, public.cards to anon, authenticated;
drop policy if exists "serials: read" on public.serials;
create policy "serials: read" on public.serials for select to anon, authenticated using (true);
drop policy if exists "cards: read" on public.cards;
create policy "cards: read" on public.cards for select to anon, authenticated using (true);

create or replace function public.mint_cards(owner uuid, ids text[]) returns bigint[]
language plpgsql security definer set search_path = public as $$
declare
    result bigint[] := '{}';
    card   text;
    got    bigint;
begin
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
    spot    text primary key check (spot ~ '^[a-z]+\.(tree|bush|rock)\.[0-9]{1,3}$'),
    gen     int not null default 0,
    gone_at timestamptz
);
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
alter table public.fish_board enable row level security;
revoke all on public.fish_board from anon, authenticated;
grant select, insert, update, delete on public.fish_board to service_role;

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
alter table public.fish_prize_days enable row level security;
alter table public.fish_prizes enable row level security;
revoke all on public.fish_prize_days, public.fish_prizes from anon, authenticated;
grant select, insert, update, delete on public.fish_prize_days, public.fish_prizes to service_role;

-- The first p_n rows of each tab of the day p_day ({ name, best, bestFish, bestN, fish, xp, me, k }: k its
-- place, rows even sharing one), and where p_user stands on each (null: not on it). (The orders are
-- js/game/fishing.js BOARDS.)
drop function if exists public.fish_board_top(uuid, int);
create or replace function public.fish_board_top(p_user uuid, p_n int, p_day text) returns jsonb
language sql stable security definer set search_path = public as $$
    with b as (select * from public.fish_board where day = p_day), r as (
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
revoke all on function public.fish_board_top(uuid, int, text) from public, anon, authenticated;
grant execute on function public.fish_board_top(uuid, int, text) to service_role;

-- A day's first call decides who was first on each tab of the day before; every call gives p_user's
-- prizes of the last 30 days ([{ day, board }]; the save keeps which it was paid already).
create or replace function public.fish_prizes_due(p_user uuid, p_day text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_before text := to_char(p_day::date - 1, 'YYYY-MM-DD');
begin
    insert into public.fish_prize_days (day) values (p_day) on conflict (day) do nothing;
    if found then
        insert into public.fish_prizes (day, board, user_id)
            -- (everyone first on a tab: rows even share the prize)
            (select p_day, 'best', user_id from public.fish_board where day = v_before
                and (best, best_n) = (select best, best_n from public.fish_board where day = v_before order by best desc, best_n desc limit 1))
            union all
            (select p_day, 'most', user_id from public.fish_board where day = v_before
                and (fish, best, best_n) = (select fish, best, best_n from public.fish_board where day = v_before order by fish desc, best desc, best_n desc limit 1))
            union all
            (select p_day, 'mastery', user_id from public.fish_board where day = v_before
                and xp = (select max(xp) from public.fish_board where day = v_before));
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('day', day, 'board', board)) from public.fish_prizes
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
create or replace function public.casino_prizes_due(p_user uuid, p_day text) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v_before text := to_char(p_day::date - 1, 'YYYY-MM-DD');
begin
    insert into public.casino_prize_days (day) values (p_day) on conflict (day) do nothing;
    if found then
        insert into public.casino_prizes (day, board, user_id, place)
            select p_day, 'win', user_id, k from (select user_id, rank() over (order by d_win desc) as k
                from public.casino_board where day = v_before and d_win > 0) x where k <= 3
            union all
            select p_day, 'net', user_id, k from (select user_id, rank() over (order by d_net desc, d_bet desc) as k
                from public.casino_board where day = v_before and d_net > 0) x where k <= 3
            union all
            select p_day, 'bet', user_id, k from (select user_id, rank() over (order by d_bet desc) as k
                from public.casino_board where day = v_before and d_bet > 0) x where k <= 3;
    end if;
    return coalesce((select jsonb_agg(jsonb_build_object('day', day, 'board', board, 'place', place)) from public.casino_prizes
        where user_id = p_user and day <= p_day and day >= to_char(p_day::date - 30, 'YYYY-MM-DD')), '[]'::jsonb);
end $$;
revoke all on function public.casino_prizes_due(uuid, text) from public, anon, authenticated;
grant execute on function public.casino_prizes_due(uuid, text) to service_role;


-- The Market in the Plaza (js/game/trade.js). Written and read only by the "play" function.
-- A card put up leaves its player's save and is kept here whole (card) until it is bought, taken back or its
-- time is up. state: open; sold (until the seller is paid: paid); back (its time up, until it is given back:
-- returned); cancelled. A card bought is its buyer's in the ledger (public.cards) from then.
create table if not exists public.market_listings (
    id        bigserial primary key,
    seller    uuid not null references auth.users (id) on delete cascade,
    name      text not null check (char_length(name) <= 40),
    count     text not null,
    n         bigint not null,
    card      jsonb not null,
    card_id   text not null,
    kind      text not null,
    rarity    text not null,
    price     bigint not null check (price > 0),
    listed_at timestamptz not null default now(),
    ends_at   timestamptz not null,
    state     text not null default 'open' check (state in ('open', 'sold', 'paid', 'back', 'returned', 'cancelled')),
    buyer     uuid references auth.users (id) on delete set null,
    buyer_name text,
    sold_at   timestamptz
);
create index if not exists market_open on public.market_listings (state, ends_at);
create index if not exists market_seller on public.market_listings (seller, state);
create index if not exists market_sold on public.market_listings (sold_at) where sold_at is not null;
alter table public.market_listings enable row level security;
revoke all on public.market_listings from anon, authenticated;
grant select, insert, update, delete on public.market_listings to service_role;
grant usage, select on sequence public.market_listings_id_seq to service_role;

-- Buys a card still up (not the seller's own), at once: the listing is sold and the card is the buyer's in
-- the ledger. Returns { id, card, price, seller }, or null when somebody got there first or its time is up.
create or replace function public.market_buy(p_id bigint, p_buyer uuid, p_name text, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
begin
    update public.market_listings set state = 'sold', buyer = p_buyer, buyer_name = left(p_name, 40), sold_at = p_now
        where id = p_id and state = 'open' and ends_at > p_now and seller <> p_buyer
        returning * into v;
    if not found then return null; end if;
    update public.cards set owner = p_buyer where card_id = v.count and n = v.n;
    return jsonb_build_object('id', v.id, 'card', v.card, 'price', v.price, 'seller', v.seller);
end $$;
revoke all on function public.market_buy(bigint, uuid, text, timestamptz) from public, anon, authenticated;
grant execute on function public.market_buy(bigint, uuid, text, timestamptz) to service_role;

-- A buy whose buyer's save could not be written: the card is up again, and the seller's in the ledger.
create or replace function public.market_unbuy(p_id bigint, p_buyer uuid) returns void
language plpgsql security definer set search_path = public as $$
declare
    v public.market_listings%rowtype;
begin
    update public.market_listings set state = 'open', buyer = null, buyer_name = null, sold_at = null
        where id = p_id and state = 'sold' and buyer = p_buyer returning * into v;
    if found then update public.cards set owner = v.seller where card_id = v.count and n = v.n; end if;
end $$;
revoke all on function public.market_unbuy(bigint, uuid) from public, anon, authenticated;
grant execute on function public.market_unbuy(bigint, uuid) to service_role;

-- A seller's listings bought and whose time is up (marked back here), not yet settled:
-- { sold: [id], back: [id], names: { id: who bought it } } (the seller alone is told who bought theirs).
create or replace function public.market_settle(p_seller uuid, p_now timestamptz) returns jsonb
language plpgsql security definer set search_path = public as $$
begin
    update public.market_listings set state = 'back' where seller = p_seller and state = 'open' and ends_at <= p_now;
    return jsonb_build_object(
        'sold', coalesce((select jsonb_agg(id) from public.market_listings where seller = p_seller and state = 'sold'), '[]'::jsonb),
        'back', coalesce((select jsonb_agg(id) from public.market_listings where seller = p_seller and state = 'back'), '[]'::jsonb),
        'names', coalesce((select jsonb_object_agg(id::text, coalesce(buyer_name, '')) from public.market_listings where seller = p_seller and state = 'sold'), '{}'::jsonb));
end $$;
revoke all on function public.market_settle(uuid, timestamptz) from public, anon, authenticated;
grant execute on function public.market_settle(uuid, timestamptz) to service_role;

-- Settled, once the seller's save holds it: sold -> paid, back -> returned.
create or replace function public.market_done(p_seller uuid, p_ids bigint[]) returns void
language sql security definer set search_path = public as $$
    update public.market_listings set state = case state when 'sold' then 'paid' when 'back' then 'returned' else state end
        where seller = p_seller and id = any(p_ids);
$$;
revoke all on function public.market_done(uuid, bigint[]) from public, anon, authenticated;
grant execute on function public.market_done(uuid, bigint[]) to service_role;

-- What each card sold for in the last day and the last week: { card_id: { d1, n1, d7, n7 } } (d: the average
-- price, n: how many sold). Shown with a card on the Market.
create or replace function public.market_prices(p_now timestamptz) returns jsonb
language sql stable security definer set search_path = public as $$
    select coalesce(jsonb_object_agg(card_id, p), '{}'::jsonb) from (
        select card_id, jsonb_build_object(
            'd1', coalesce(round(avg(price) filter (where sold_at > p_now - interval '1 day')), 0),
            'n1', count(*) filter (where sold_at > p_now - interval '1 day'),
            'd7', round(avg(price)), 'n7', count(*)) as p
        from public.market_listings
        where state in ('sold', 'paid') and sold_at > p_now - interval '7 days'
        group by card_id) t;
$$;
revoke all on function public.market_prices(timestamptz) from public, anon, authenticated;
grant execute on function public.market_prices(timestamptz) to service_role;
