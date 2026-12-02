-- DreamGravity cloud saves. Run this once in the Supabase SQL editor of your project.
--
-- One row per player: the whole save as JSON, and a revision number that goes up with every write so
-- two devices cannot silently overwrite each other.

create table if not exists public.saves (
    user_id    uuid primary key default auth.uid() references auth.users (id) on delete cascade,
    data       jsonb not null,
    rev        bigint not null default 1,
    updated_at timestamptz not null default now()
);

alter table public.saves enable row level security;

-- A save is a few dozen kilobytes. Refuse anything far bigger, so the table cannot be used as free storage.
alter table public.saves drop constraint if exists saves_size;
alter table public.saves add constraint saves_size check (pg_column_size(data) < 2000000);

-- Signed-in players may use the table at all (the policies below then narrow it to their own row).
-- Newer projects do not grant this by themselves.
grant select, insert, update on public.saves to authenticated;

-- A signed-in player can read, create and change their own row, and nobody else's.
drop policy if exists "own save: read" on public.saves;
create policy "own save: read" on public.saves for select to authenticated using (auth.uid() = user_id);

drop policy if exists "own save: create" on public.saves;
create policy "own save: create" on public.saves for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "own save: change" on public.saves;
create policy "own save: change" on public.saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Card numbers: one count per card design for the whole game, so there is a single #1 of each card.
-- Anyone playing may take the next numbers, signed in or not (a guest's cards keep their numbers when
-- the guest signs in later). Numbers are only ever handed out through this function.
create table if not exists public.serials (
    card_id text primary key,
    n       bigint not null default 0
);

alter table public.serials enable row level security;
grant select on public.serials to anon, authenticated;
drop policy if exists "serials: read" on public.serials;
create policy "serials: read" on public.serials for select to anon, authenticated using (true);

create or replace function public.take_serials(ids text[]) returns bigint[]
language plpgsql security definer set search_path = public as $$
declare
    result bigint[] := '{}';
    card   text;
    got    bigint;
begin
    if ids is null or coalesce(array_length(ids, 1), 0) = 0 or array_length(ids, 1) > 12 then
        raise exception 'take_serials: between 1 and 12 cards at a time';
    end if;
    foreach card in array ids loop
        if card !~ '^[a-z][a-z_]{1,40}$' then
            raise exception 'take_serials: not a card id';
        end if;
        insert into public.serials as s (card_id, n) values (card, 1)
            on conflict (card_id) do update set n = s.n + 1
            returning s.n into got;
        result := result || got;
    end loop;
    return result;
end $$;

revoke all on function public.take_serials(text[]) from public;
grant execute on function public.take_serials(text[]) to anon, authenticated;

-- Keep updated_at honest.
create or replace function public.saves_touch() returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end $$;

drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before update on public.saves for each row execute function public.saves_touch();
