create table if not exists public.hokm_match_history (
  id bigint generated always as identity primary key,
  room_id uuid not null references public.hokm_rooms(id) on delete cascade,
  user_id uuid not null references public.game_profiles(id) on delete cascade,
  room_code text not null,
  team integer not null check (team in (1,2)),
  result text not null check (result in ('win','loss')),
  target_hands integer not null check (target_hands in (3,5,7)),
  own_matches integer not null default 0,
  opponent_matches integer not null default 0,
  entry_fee bigint not null default 0,
  total_pot bigint not null default 0,
  payout bigint not null default 0,
  played_at timestamptz not null default now(),
  unique(room_id,user_id)
);
create index if not exists hokm_match_history_user_time_idx on public.hokm_match_history(user_id,played_at desc);
alter table public.hokm_match_history enable row level security;
drop policy if exists hokm_history_read_own on public.hokm_match_history;
create policy hokm_history_read_own on public.hokm_match_history for select to authenticated
using (user_id=auth.uid() or public.game_is_manager());

create or replace function public.hokm_capture_match_history()
returns trigger language plpgsql security definer set search_path=public,pg_temp as $$
begin
 if new.status='finished' and old.status is distinct from 'finished' then
  insert into public.hokm_match_history(room_id,user_id,room_code,team,result,target_hands,own_matches,opponent_matches,entry_fee,total_pot,payout)
  select new.id,hp.user_id,new.code,hp.team,
   case when hp.team=new.winner_team then 'win' else 'loss' end,new.target_hands,
   case when hp.team=1 then new.team1_matches else new.team2_matches end,
   case when hp.team=1 then new.team2_matches else new.team1_matches end,
   new.entry_fee,new.pot,
   coalesce((select sum(l.delta) from public.game_coin_ledger l where l.user_id=hp.user_id and l.reference_id=new.id and l.reason='hokm_prize'),0)
  from public.hokm_players hp where hp.room_id=new.id and not hp.is_bot
  on conflict(room_id,user_id) do nothing;
 end if;
 return new;
end $$;
drop trigger if exists hokm_match_history_capture on public.hokm_rooms;
create trigger hokm_match_history_capture after update of status on public.hokm_rooms
for each row execute function public.hokm_capture_match_history();

create or replace function public.hokm_social_search(p_query text)
returns table(user_id uuid,username text,display_name text,following boolean)
language plpgsql stable security definer set search_path=public,pg_temp as $$
declare q text:=lower(trim(coalesce(p_query,'')));
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 if length(q)<2 then return; end if;
 return query select gp.id,gp.username,gp.display_name,
  exists(select 1 from public.game_follows f where f.follower_id=auth.uid() and f.followed_id=gp.id)
 from public.game_profiles gp where gp.status='active' and gp.id<>auth.uid()
  and gp.username ilike '%'||replace(replace(q,'%','\\%'),'_','\\_')||'%'
 order by gp.username limit 20;
end $$;

create or replace function public.hokm_my_friends()
returns jsonb language sql stable security definer set search_path=public as $$
 select case when public.game_is_active() then coalesce(jsonb_agg(jsonb_build_object(
  'user_id',gp.id,'username',gp.username,'display_name',gp.display_name,'followed_at',f.created_at
 ) order by gp.username),'[]'::jsonb) else '[]'::jsonb end
 from public.game_follows f join public.game_profiles gp on gp.id=f.followed_id
 where f.follower_id=auth.uid() and gp.status='active';
$$;

create or replace function public.hokm_my_match_history(p_limit integer default 50)
returns setof public.hokm_match_history language sql stable security definer set search_path=public as $$
 select h.* from public.hokm_match_history h where h.user_id=auth.uid()
 order by h.played_at desc limit greatest(1,least(coalesce(p_limit,50),100));
$$;
revoke all on function public.hokm_social_search(text) from public,anon;
grant execute on function public.hokm_social_search(text) to authenticated;
revoke all on function public.hokm_my_friends() from public,anon;
grant execute on function public.hokm_my_friends() to authenticated;
revoke all on function public.hokm_my_match_history(integer) from public,anon;
grant execute on function public.hokm_my_match_history(integer) to authenticated;
