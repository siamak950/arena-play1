create or replace function public.archer_round_join()
returns jsonb language plpgsql security definer
set search_path to 'public', 'pg_temp'
as $function$
declare u uuid:=auth.uid(); r public.archer_rounds%rowtype; prof public.game_profiles%rowtype;
begin
 if u is null then raise exception 'login_required'; end if;
 perform pg_advisory_xact_lock(hashtext('archer_round_global'));
 select * into prof from public.game_profiles where id=u and status='active' for update;
 if not found then raise exception 'active_player_required'; end if;
 if prof.coins<10 then raise exception 'insufficient_coins'; end if;
 select * into r from public.archer_rounds where status in ('lobby','active') order by created_at desc limit 1 for update;
 if found and r.status='active' and r.ends_at<=now() then perform public.archer_round_finalize(r.id); r:=null; end if;
 if r.id is null then insert into public.archer_rounds(join_until) values(now()+interval '6 seconds') returning * into r; end if;
 if r.status='lobby' and now()>r.join_until then update public.archer_rounds set status='active',started_at=now(),ends_at=now()+interval '15 seconds' where id=r.id returning * into r; end if;
 if r.status='lobby' or (r.status='active' and now()<r.ends_at) then insert into public.archer_round_players(round_id,user_id) values(r.id,u) on conflict do nothing; end if;
 return jsonb_build_object('round_id',r.id,'status',r.status,'joined',exists(select 1 from public.archer_round_players where round_id=r.id and user_id=u),'join_until',r.join_until,'started_at',r.started_at,'ends_at',r.ends_at);
end $function$;