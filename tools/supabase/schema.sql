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
