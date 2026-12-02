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

-- A signed-in player can read, create and change their own row, and nobody else's.
drop policy if exists "own save: read" on public.saves;
create policy "own save: read" on public.saves for select to authenticated using (auth.uid() = user_id);

drop policy if exists "own save: create" on public.saves;
create policy "own save: create" on public.saves for insert to authenticated with check (auth.uid() = user_id);

drop policy if exists "own save: change" on public.saves;
create policy "own save: change" on public.saves for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Keep updated_at honest.
create or replace function public.saves_touch() returns trigger language plpgsql as $$
begin
    new.updated_at = now();
    return new;
end $$;

drop trigger if exists saves_touch on public.saves;
create trigger saves_touch before update on public.saves for each row execute function public.saves_touch();
