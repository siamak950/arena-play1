create or replace function public.archer_round_finalize(p_round_id uuid)
returns jsonb language plpgsql security definer
set search_path to 'public', 'pg_temp'
as $function$
declare r public.archer_rounds%rowtype; shot record; prof public.game_profiles%rowtype; st public.archer_economy_state%rowtype; paid jsonb; n integer;
begin
 if auth.uid() is null then raise exception 'login_required'; end if;
 perform pg_advisory_xact_lock(hashtext('archer_round_global'));
 select * into r from public.archer_rounds where id=p_round_id for update;
 if not found then raise exception 'round_not_found'; end if;
 if r.status='finished' then return jsonb_build_object('status','finished','duplicate',true); end if;
 if r.status='lobby' then return jsonb_build_object('status','lobby'); end if;
 select count(*) into n from public.archer_round_players where round_id=r.id;
 if now()<r.ends_at then return jsonb_build_object('status','active','pending',true); end if;
 update public.archer_rounds set status='settling' where id=r.id;
 for shot in select * from public.archer_round_shots where round_id=r.id order by user_id for update loop
   update public.game_profiles set coins=coins+shot.score,updated_at=now() where id=shot.user_id returning * into prof;
   if shot.score>0 then insert into public.game_coin_ledger(user_id,delta,reason,reference_id) values(shot.user_id,shot.score,'archer_round_shot_refund',shot.id); end if;
   insert into public.archer_human_stats(user_id,display_name,points,shots,last_shot_at,updated_at)
   values(shot.user_id,coalesce(nullif(prof.display_name,''),'کماندار'),shot.score,1,now(),now())
   on conflict(user_id) do update set display_name=excluded.display_name,points=archer_human_stats.points+excluded.points,shots=archer_human_stats.shots+1,last_shot_at=now(),updated_at=now();
   if shot.score<10 then
     insert into public.archer_economy_contributions(actor_type,actor_id,amount) values('human',shot.user_id::text,10-shot.score)
     on conflict(actor_type,actor_id) do update set amount=archer_economy_contributions.amount+excluded.amount,updated_at=now();
   else
     update public.archer_economy_state set eligible_users=case when shot.user_id=any(eligible_users) then eligible_users else array_append(eligible_users,shot.user_id) end,updated_at=now() where id=true;
   end if;
   update public.archer_round_shots set settled_at=now() where id=shot.id;
 end loop;
 update public.archer_economy_state set pot=pot+(select coalesce(sum(10-score),0) from public.archer_round_shots where round_id=r.id),updated_at=now() where id=true;
 select * into st from public.archer_economy_state where id=true;
 if cardinality(st.eligible_users)+cardinality(st.eligible_bot_ids)>0 then paid:=public.archer_distribute_pot(r.id,'system','0'); end if;
 insert into public.archer_economy_shots(shot_id,user_id,score,refund,payout,balance_after,pot_after)
 select rs.id,rs.user_id,rs.score,rs.score,
   coalesce((select sum(l.delta) from public.game_coin_ledger l where l.user_id=rs.user_id and l.reference_id=r.id and l.reason='archer_pot_payout'),0),
   gp.coins,(select pot from public.archer_economy_state where id=true)
 from public.archer_round_shots rs join public.game_profiles gp on gp.id=rs.user_id
 where rs.round_id=r.id on conflict(shot_id) do nothing;
 update public.archer_rounds set status='finished',finalized_at=now() where id=r.id;
 return jsonb_build_object('status','finished','round_id',r.id,'shots',(select count(*) from public.archer_round_shots where round_id=r.id),'pot',(select pot from public.archer_economy_state where id=true),'distribution',coalesce(paid,'{}'::jsonb));
end $function$;

create or replace function public.archer_round_state(p_round_id uuid)
returns jsonb language plpgsql security definer
set search_path to 'public', 'pg_temp'
as $function$
declare u uuid:=auth.uid(); r public.archer_rounds%rowtype; mine public.archer_round_shots%rowtype; total_players integer; total_shots integer;
begin
 if u is null then raise exception 'login_required'; end if;
 select * into r from public.archer_rounds where id=p_round_id;
 if not found or not exists(select 1 from public.archer_round_players where round_id=r.id and user_id=u) then raise exception 'round_not_found'; end if;
 if r.status='lobby' and now()>=r.join_until then
   update public.archer_rounds set status='active',started_at=now(),ends_at=now()+interval '15 seconds' where id=r.id returning * into r;
 end if;
 select count(*) into total_players from public.archer_round_players where round_id=r.id;
 select count(*) into total_shots from public.archer_round_shots where round_id=r.id;
 if r.status='active' and now()>=r.ends_at then
   perform public.archer_round_finalize(r.id);
   select * into r from public.archer_rounds where id=p_round_id;
 end if;
 select * into mine from public.archer_round_shots where round_id=r.id and user_id=u;
 return jsonb_build_object('round_id',r.id,'status',r.status,'join_until',r.join_until,'started_at',r.started_at,'ends_at',r.ends_at,'players',total_players,'shots',total_shots,
 'my_shot',case when mine.id is null then null else jsonb_build_object('score',mine.score,'impact_x',mine.impact_x,'impact_y',mine.impact_y) end);
end $function$;