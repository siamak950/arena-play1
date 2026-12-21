);
create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount bigint not null check (amount <> 0),
  kind text not null,
  room_id uuid,
  created_at timestamptz not null default now()
);
create index if not exists transactions_user_created_idx
  on public.transactions(user_id, created_at desc);
create table if not exists public.game_rooms (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id),
  player_id uuid references auth.users(id),
  stake bigint not null check (stake > 0),
  status public.room_status not null default 'waiting',
  created_at timestamptz not null default now()
);
create table if not exists public.game_results (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null unique references public.game_rooms(id),
  winner_id uuid not null references auth.users(id),
  payout bigint not null check (payout > 0),
  created_at timestamptz not null default now()
);

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name)
    values (new.id, coalesce(new.raw_user_meta_data->>'display_name',''))
    on conflict (id) do nothing;
  insert into public.coin_balances(user_id) values (new.id)
    on conflict (user_id) do nothing;
  return new;
end; $$;
drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Defense-in-depth RLS. The proxy uses the service key only after verifying a JWT.
alter table public.profiles enable row level security;
alter table public.coin_balances enable row level security;
alter table public.transactions enable row level security;
alter table public.game_rooms enable row level security;
alter table public.game_results enable row level security;

drop policy if exists profiles_self on public.profiles;
create policy profiles_self on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
drop policy if exists balance_self on public.coin_balances;
create policy balance_self on public.coin_balances for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists transactions_self on public.transactions;
create policy transactions_self on public.transactions for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists rooms_participant on public.game_rooms;
create policy rooms_participant on public.game_rooms for select to authenticated
  using ((select auth.uid()) in (host_id, player_id));
drop policy if exists results_participant on public.game_results;
create policy results_participant on public.game_results for select to authenticated
  using (exists (select 1 from public.game_rooms r
                 where r.id = room_id
                   and (select auth.uid()) in (r.host_id, r.player_id)));

-- Backend-only functions. The explicit actor parameter is checked in every function.
create or replace function public.create_room_and_debit(p_actor uuid, p_stake bigint)
returns uuid language plpgsql security definer set search_path = '' as $$
declare rid uuid;
begin
  if p_stake <= 0 then raise exception 'invalid stake'; end if;
  update public.coin_balances set balance = balance - p_stake, updated_at = now()
    where user_id = p_actor and balance >= p_stake;
  if not found then raise exception 'insufficient balance'; end if;
  insert into public.game_rooms(host_id, stake) values (p_actor, p_stake) returning id into rid;
  insert into public.transactions(user_id, amount, kind, room_id)
    values (p_actor, -p_stake, 'game_stake', rid);
  return rid;
end; $$;
