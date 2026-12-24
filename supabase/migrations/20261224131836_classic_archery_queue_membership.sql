-- Enforce one active match per Arena Play account across both player slots.
create table if not exists public.classic_archery_active_players (
 user_id uuid primary key references public.game_profiles(id) on delete cascade,
 match_id uuid not null references public.classic_archery_matches(id) on delete cascade,
 created_at timestamptz not null default now()
);
alter table public.classic_archery_active_players enable row level security;
revoke all on public.classic_archery_active_players from public,anon,authenticated;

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
  delete from public.classic_archery_active_players where match_id=m.id;
 else
  update public.classic_archery_matches set turn_no=turn_no+1,
   turn_user_id=case when turn_user_id=player_one then player_two else player_one end,
   target_x=.25+random()*.5,target_y=.25+random()*.5,wind_x=(random()-.5)*.12,wind_y=(random()-.5)*.08,
   turn_started_at=now(),turn_deadline=now()+interval '12 seconds' where id=m.id;
 end if;
end $$;

create or replace function public.classic_archery_join()
returns jsonb language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); m public.classic_archery_matches%rowtype; prof public.game_profiles%rowtype; existing_id uuid; affected integer;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 perform pg_advisory_xact_lock(hashtextextended(uid::text,0));
 select * into prof from public.game_profiles where id=uid;
 if not found or prof.status<>'active' then raise exception 'profile_not_active'; end if;
 with stale as (
  update public.classic_archery_matches set status='cancelled' where status='waiting' and created_at<now()-interval '2 minutes' returning id,player_one
 ) delete from public.classic_archery_active_players ap using stale where ap.match_id=stale.id and ap.user_id=stale.player_one;
 select ap.match_id into existing_id from public.classic_archery_active_players ap where ap.user_id=uid;
 if found then
  select * into m from public.classic_archery_matches where id=existing_id;
  if found and m.status in('waiting','active') then return jsonb_build_object('match_id',m.id,'status',m.status,'balance',prof.coins); end if;
  delete from public.classic_archery_active_players where user_id=uid;
 end if;
 select * into m from public.classic_archery_matches where status='waiting' and player_one<>uid and player_two is null
 order by created_at asc limit 1 for update skip locked;
 if found then
  insert into public.classic_archery_active_players(user_id,match_id) values(uid,m.id) on conflict(user_id) do nothing;
  get diagnostics affected=row_count;
  if affected=0 then
   select ap.match_id into existing_id from public.classic_archery_active_players ap where ap.user_id=uid;
   select * into m from public.classic_archery_matches where id=existing_id;
   return jsonb_build_object('match_id',m.id,'status',m.status,'balance',prof.coins);
  end if;
  update public.classic_archery_matches set player_two=uid,status='active',turn_user_id=player_one,
   target_x=.25+random()*.5,target_y=.25+random()*.5,wind_x=(random()-.5)*.12,wind_y=(random()-.5)*.08,
   started_at=now(),turn_started_at=now(),turn_deadline=now()+interval '12 seconds'
  where id=m.id returning * into m;
 else
  insert into public.classic_archery_matches(player_one,status) values(uid,'waiting') returning * into m;
  insert into public.classic_archery_active_players(user_id,match_id) values(uid,m.id);
 end if;
 return jsonb_build_object('match_id',m.id,'status',m.status,'balance',prof.coins);
end $$;

create or replace function public.classic_archery_cancel_queue(p_match_id uuid)
returns boolean language plpgsql security definer set search_path=public as $$
declare uid uuid:=auth.uid(); changed integer;
begin
 if uid is null then raise exception 'not_authenticated'; end if;
 update public.classic_archery_matches set status='cancelled' where id=p_match_id and player_one=uid and player_two is null and status='waiting';
 get diagnostics changed=row_count;
 if changed>0 then delete from public.classic_archery_active_players where user_id=uid and match_id=p_match_id; end if;
 return changed>0;
end $$;