-- Reconstructed online 1v1 archery duel. Uses the existing Arena Play auth/profile.
create table if not exists public.classic_archery_matches (
 id uuid primary key default gen_random_uuid(),
 player_one uuid not null references public.game_profiles(id) on delete cascade,
 player_two uuid references public.game_profiles(id) on delete cascade,
 status text not null default 'waiting' check(status in ('waiting','active','finished','cancelled')),
 turn_user_id uuid references public.game_profiles(id),
 turn_no integer not null default 1 check(turn_no between 1 and 10),
 total_turns integer not null default 10 check(total_turns=10),
 target_x double precision not null default .5 check(target_x between 0 and 1),
 target_y double precision not null default .5 check(target_y between 0 and 1),
 wind_x double precision not null default 0, wind_y double precision not null default 0,
 turn_started_at timestamptz, turn_deadline timestamptz,
 player_one_score integer not null default 0, player_two_score integer not null default 0,
 winner_id uuid references public.game_profiles(id), created_at timestamptz not null default now(),
 started_at timestamptz, finished_at timestamptz,
 constraint classic_archery_distinct_players check(player_two is null or player_one<>player_two)
);
create unique index if not exists classic_archery_one_open_match on public.classic_archery_matches(player_one) where status in ('waiting','active');
create unique index if not exists classic_archery_two_open_match on public.classic_archery_matches(player_two) where player_two is not null and status='active';
create index if not exists classic_archery_queue_idx on public.classic_archery_matches(created_at) where status='waiting';
create table if not exists public.classic_archery_shots (
 id uuid primary key default gen_random_uuid(), match_id uuid not null references public.classic_archery_matches(id) on delete cascade,
 user_id uuid not null references public.game_profiles(id) on delete cascade,
 turn_no integer not null check(turn_no between 1 and 10), aim_x double precision, aim_y double precision,
 target_x double precision not null, target_y double precision not null,
 wind_x double precision not null default 0, wind_y double precision not null default 0,
 score integer not null default 0 check(score in (0,2,4,6,8,10)), timed_out boolean not null default false,
 created_at timestamptz not null default now(), unique(match_id,turn_no)
);
create index if not exists classic_archery_shots_match_idx on public.classic_archery_shots(match_id,turn_no);
create table if not exists public.classic_archery_stats (
 user_id uuid primary key references public.game_profiles(id) on delete cascade, display_name text not null default 'کماندار',
 matches bigint not null default 0, wins bigint not null default 0, losses bigint not null default 0,
 draws bigint not null default 0, total_score bigint not null default 0, total_shots bigint not null default 0,
 updated_at timestamptz not null default now()
);
alter table public.classic_archery_matches enable row level security;
alter table public.classic_archery_shots enable row level security;
alter table public.classic_archery_stats enable row level security;
drop policy if exists classic_archery_match_participant_read on public.classic_archery_matches;
create policy classic_archery_match_participant_read on public.classic_archery_matches for select to authenticated
using(player_one=(select auth.uid()) or player_two=(select auth.uid()));
drop policy if exists classic_archery_shots_participant_read on public.classic_archery_shots;
create policy classic_archery_shots_participant_read on public.classic_archery_shots for select to authenticated
using(exists(select 1 from public.classic_archery_matches m where m.id=match_id and (m.player_one=(select auth.uid()) or m.player_two=(select auth.uid()))));
drop policy if exists classic_archery_stats_read on public.classic_archery_stats;
create policy classic_archery_stats_read on public.classic_archery_stats for select to authenticated using(true);
revoke all on public.classic_archery_matches,public.classic_archery_shots,public.classic_archery_stats from anon,authenticated;
grant select on public.classic_archery_matches,public.classic_archery_shots,public.classic_archery_stats to authenticated;

create or replace function public.classic_archery_advance(p_match_id uuid,p_user_id uuid,p_score integer,p_aim_x double precision,p_aim_y double precision,p_timed_out boolean default false)
returns void language plpgsql security definer set search_path=public as $$
declare m public.classic_archery_matches%rowtype;
begin
 select * into m from public.classic_archery_matches where id=p_match_id for update;
 if not found or m.status<>'active' or m.turn_user_id<>p_user_id then raise exception 'not_your_turn'; end if;
 insert into public.classic_archery_shots(match_id,user_id,turn_no,aim_x,aim_y,target_x,target_y,wind_x,wind_y,score,timed_out)
 values(m.id,p_user_id,m.turn_no,p_aim_x,p_aim_y,m.target_x,m.target_y,m.wind_x,m.wind_y,p_score,p_timed_out);
 update public.classic_archery_matches
 set player_one_score=player_one_score+case when p_user_id=player_one then p_score else 0 end,
     player_two_score=player_two_score+case when p_user_id=player_two then p_score else 0 end where id=m.id;
 if m.turn_no>=m.total_turns then
  update public.classic_archery_matches set status='finished',finished_at=now(),turn_deadline=null,
   winner_id=case
    when player_one_score+case when p_user_id=player_one then p_score else 0 end >
         player_two_score+case when p_user_id=player_two then p_score else 0 end then player_one
    when player_one_score+case when p_user_id=player_one then p_score else 0 end <
         player_two_score+case when p_user_id=player_two then p_score else 0 end then player_two else null end
  where id=m.id;
  insert into public.classic_archery_stats(user_id,display_name,matches,wins,losses,draws,total_score,total_shots,updated_at)
  select gp.id,coalesce(nullif(gp.display_name,''),nullif(gp.username,''),'کماندار'),1,
   case when x.winner_id=gp.id then 1 else 0 end,
   case when x.winner_id is not null and x.winner_id<>gp.id then 1 else 0 end,
   case when x.winner_id is null then 1 else 0 end,
   coalesce(sum(s.score),0),count(s.id),now()
  from public.classic_archery_matches x join public.game_profiles gp on gp.id in(x.player_one,x.player_two)
  left join public.classic_archery_shots s on s.match_id=x.id and s.user_id=gp.id
  where x.id=m.id group by gp.id,gp.display_name,gp.username,x.winner_id
  on conflict(user_id) do update set display_name=excluded.display_name,
   matches=public.classic_archery_stats.matches+1,wins=public.classic_archery_stats.wins+excluded.wins,
   losses=public.classic_archery_stats.losses+excluded.losses,draws=public.classic_archery_stats.draws+excluded.draws,
   total_score=public.classic_archery_stats.total_score+excluded.total_score,
   total_shots=public.classic_archery_stats.total_shots+excluded.total_shots,updated_at=now();
 else
  update public.classic_archery_matches set turn_no=turn_no+1,
   turn_user_id=case when turn_user_id=player_one then player_two else player_one end,
   target_x=.25+random()*.5,target_y=.25+random()*.5,wind_x=(random()-.5)*.12,wind_y=(random()-.5)*.08,
   turn_started_at=now(),turn_deadline=now()+interval '12 seconds' where id=m.id;
 end if;
end $$;

create or replace function public.classic_archery_join()
returns jsonb language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); m public.classic_archery_matches%rowtype; prof public.game_profiles%rowtype;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select * into prof from public.game_profiles where id=uid;
 if not found or prof.status<>'active' then raise exception 'profile_not_active'; end if;
 update public.classic_archery_matches set status='cancelled' where status='waiting' and created_at<now()-interval '2 minutes';
 select * into m from public.classic_archery_matches where status in('waiting','active') and (player_one=uid or player_two=uid)
 order by created_at desc limit 1 for update;
 if found then return jsonb_build_object('match_id',m.id,'status',m.status,'balance',prof.coins); end if;
 select * into m from public.classic_archery_matches where status='waiting' and player_one<>uid and player_two is null
 order by created_at asc limit 1 for update skip locked;
 if found then
  update public.classic_archery_matches set player_two=uid,status='active',turn_user_id=player_one,
   target_x=.25+random()*.5,target_y=.25+random()*.5,wind_x=(random()-.5)*.12,wind_y=(random()-.5)*.08,
   started_at=now(),turn_started_at=now(),turn_deadline=now()+interval '12 seconds'
  where id=m.id returning * into m;
 else insert into public.classic_archery_matches(player_one,status) values(uid,'waiting') returning * into m;
 end if;
 return jsonb_build_object('match_id',m.id,'status',m.status,'balance',prof.coins);
end $$;

create or replace function public.classic_archery_cancel_queue(p_match_id uuid)
returns boolean language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid();
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 update public.classic_archery_matches set status='cancelled'
 where id=p_match_id and player_one=uid and player_two is null and status='waiting';
 return found;
end $$;

create or replace function public.classic_archery_state(p_match_id uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); m public.classic_archery_matches%rowtype; shot jsonb;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 select * into m from public.classic_archery_matches where id=p_match_id and (player_one=uid or player_two=uid) for update;
 if not found then raise exception 'match_not_found'; end if;
 if m.status='active' and m.turn_deadline is not null and m.turn_deadline<=now() then
  perform public.classic_archery_advance(m.id,m.turn_user_id,0,null,null,true);
  select * into m from public.classic_archery_matches where id=p_match_id;
 end if;
 select coalesce(jsonb_agg(jsonb_build_object('turn_no',s.turn_no,'user_id',s.user_id,'score',s.score,'aim_x',s.aim_x,'aim_y',s.aim_y,'timed_out',s.timed_out,'created_at',s.created_at) order by s.turn_no),'[]'::jsonb)
 into shot from public.classic_archery_shots s where s.match_id=m.id;
 return jsonb_build_object('match_id',m.id,'status',m.status,'player_one',m.player_one,'player_two',m.player_two,
  'turn_user_id',m.turn_user_id,'turn_no',m.turn_no,'total_turns',m.total_turns,'target_x',m.target_x,'target_y',m.target_y,
  'wind_x',m.wind_x,'wind_y',m.wind_y,'turn_deadline',m.turn_deadline,'player_one_score',m.player_one_score,
  'player_two_score',m.player_two_score,'winner_id',m.winner_id,'my_user_id',uid,'shots',shot);
end $$;

create or replace function public.classic_archery_shoot(p_match_id uuid,p_aim_x double precision,p_aim_y double precision)
returns jsonb language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); m public.classic_archery_matches%rowtype; ax double precision; ay double precision; dist double precision; pts integer;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 if p_aim_x is null or p_aim_y is null or p_aim_x<0 or p_aim_x>1 or p_aim_y<0 or p_aim_y>1 then raise exception 'invalid_aim'; end if;
 select * into m from public.classic_archery_matches where id=p_match_id and status='active' and (player_one=uid or player_two=uid) for update;
 if not found then raise exception 'match_not_active'; end if;
 if m.turn_user_id<>uid then raise exception 'not_your_turn'; end if;
 if m.turn_deadline<=now() then perform public.classic_archery_advance(m.id,uid,0,null,null,true); return jsonb_build_object('ok',false,'reason','turn_expired'); end if;
 ax=greatest(0,least(1,p_aim_x+m.wind_x)); ay=greatest(0,least(1,p_aim_y+m.wind_y));
 dist=sqrt(power(ax-m.target_x,2)+power(ay-m.target_y,2));
 pts=case when dist<=.035 then 10 when dist<=.075 then 8 when dist<=.125 then 6 when dist<=.185 then 4 when dist<=.26 then 2 else 0 end;
 perform public.classic_archery_advance(m.id,uid,pts,p_aim_x,p_aim_y,false);
 return jsonb_build_object('ok',true,'score',pts,'distance',dist);
end $$;
revoke all on function public.classic_archery_advance(uuid,uuid,integer,double precision,double precision,boolean) from public,anon,authenticated;
revoke all on function public.classic_archery_join() from public,anon;
revoke all on function public.classic_archery_cancel_queue(uuid) from public,anon;
revoke all on function public.classic_archery_state(uuid) from public,anon;
revoke all on function public.classic_archery_shoot(uuid,double precision,double precision) from public,anon;
grant execute on function public.classic_archery_join() to authenticated;
grant execute on function public.classic_archery_cancel_queue(uuid) to authenticated;
grant execute on function public.classic_archery_state(uuid) to authenticated;
grant execute on function public.classic_archery_shoot(uuid,double precision,double precision) to authenticated;