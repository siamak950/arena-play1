create or replace function public.archer_round_finalize(p_round_id uuid)
returns jsonb language plpgsql security definer set search_path=public,pg_temp as $$
declare
 r public.archer_rounds%rowtype;
 st public.archer_economy_state%rowtype;
 sh record;
 v_players integer;
 v_score_refunds bigint;
 v_center_refunds bigint;
 v_pool bigint;
 v_winner_count integer;
 v_idx integer:=0;
 v_weight integer;
 v_weight_total integer:=0;
 v_paid bigint:=0;
 v_pay bigint;
 v_balance bigint;
 v_payouts jsonb:='[]'::jsonb;
begin
 if auth.uid() is null then raise exception 'login_required'; end if;
 perform pg_advisory_xact_lock(hashtext('archer_round_global'));
 select * into r from public.archer_rounds where id=p_round_id for update;
 if not found then raise exception 'round_not_found'; end if;
 if r.status='finished' then return jsonb_build_object('status','finished','duplicate',true); end if;
 if r.status='lobby' then return jsonb_build_object('status','lobby'); end if;
 if now()<r.ends_at then return jsonb_build_object('status','active','pending',true); end if;
 update public.archer_rounds set status='settling' where id=r.id;
 select count(*) into v_players from public.archer_round_players where round_id=r.id;
 select coalesce(sum(score),0) into v_score_refunds from public.archer_round_shots where round_id=r.id;
 select count(*)*10 into v_center_refunds from public.archer_round_shots where round_id=r.id and score=10;
 for sh in select * from public.archer_round_shots where round_id=r.id and score>0 order by user_id,shot_no for update loop
   update public.game_profiles set coins=coins+sh.score,updated_at=now() where id=sh.user_id returning coins into v_balance;
   insert into public.game_coin_ledger(user_id,delta,reason,reference_id) values(sh.user_id,sh.score,'archer_shot_refund',sh.id);
 end loop;
 insert into public.archer_human_stats(user_id,display_name,points,shots,last_shot_at,updated_at)
 select rs.user_id,coalesce(nullif(gp.display_name,''),'کماندار'),sum(rs.score),count(*),max(rs.submitted_at),now()
 from public.archer_round_shots rs join public.game_profiles gp on gp.id=rs.user_id
 where rs.round_id=r.id group by rs.user_id,gp.display_name
 on conflict(user_id) do update set display_name=excluded.display_name,points=archer_human_stats.points+excluded.points,shots=archer_human_stats.shots+excluded.shots,last_shot_at=excluded.last_shot_at,updated_at=now();
 update public.archer_economy_state set pot=pot+(v_players*30-coalesce(v_score_refunds,0)),updated_at=now() where id=true;
 select * into st from public.archer_economy_state where id=true for update;
 v_pool:=greatest(st.pot-st.protected_reserve,0);
 select count(*) into v_winner_count from (select user_id from public.archer_round_shots where round_id=r.id group by user_id) q;
 v_winner_count:=least(v_winner_count,3);
 if v_winner_count>0 and v_pool>0 then
   if v_winner_count=1 then v_weight_total:=50; elsif v_winner_count=2 then v_weight_total:=80; else v_weight_total:=100; end if;
   for sh in
     select rs.user_id,sum(rs.score)::bigint total_score,min(rp.joined_at) joined_at
     from public.archer_round_shots rs join public.archer_round_players rp on rp.round_id=rs.round_id and rp.user_id=rs.user_id
     where rs.round_id=r.id group by rs.user_id order by total_score desc,joined_at asc,rs.user_id asc limit 3
   loop
     v_idx:=v_idx+1;
     v_weight:=case v_idx when 1 then 50 when 2 then 30 else 20 end;
     v_pay:=case when v_idx=v_winner_count then v_pool-v_paid else floor(v_pool::numeric*v_weight/v_weight_total)::bigint end;
     if v_pay>0 then
       update public.game_profiles set coins=coins+v_pay,updated_at=now() where id=sh.user_id returning coins into v_balance;
       insert into public.game_coin_ledger(user_id,delta,reason,reference_id) values(sh.user_id,v_pay,'archer_rank_payout',r.id);
       v_paid:=v_paid+v_pay;
       v_payouts:=v_payouts||jsonb_build_array(jsonb_build_object('user_id',sh.user_id,'rank',v_idx,'score',sh.total_score,'coins',v_pay,'balance',v_balance));
     end if;
   end loop;
   update public.archer_economy_state set pot=protected_reserve,eligible_users='{}'::uuid[],eligible_bot_ids='{}'::integer[],updated_at=now() where id=true;
   delete from public.archer_economy_contributions;
 end if;
 insert into public.archer_economy_shots(shot_id,user_id,score,refund,payout,balance_after,pot_after)
 select rs.id,rs.user_id,rs.score,rs.score,
   coalesce((select sum(l.delta) from public.game_coin_ledger l where l.user_id=rs.user_id and l.reference_id=r.id and l.reason='archer_rank_payout'),0),
   gp.coins,(select pot from public.archer_economy_state where id=true)
 from public.archer_round_shots rs join public.game_profiles gp on gp.id=rs.user_id
 where rs.round_id=r.id on conflict(shot_id) do nothing;
 update public.archer_round_shots set settled_at=now() where round_id=r.id;
 update public.archer_rounds set status='finished',finalized_at=now() where id=r.id;
 return jsonb_build_object('status','finished','round_id',r.id,'players',v_players,'shots',(select count(*) from public.archer_round_shots where round_id=r.id),
   'score_refunds',coalesce(v_score_refunds,0),'center_refunds',coalesce(v_center_refunds,0),'pot_paid',v_paid,
   'pot_remaining',(select pot from public.archer_economy_state where id=true),'payouts',v_payouts);
end $$;
revoke all on function public.archer_round_finalize(uuid) from public,anon;
grant execute on function public.archer_round_finalize(uuid) to authenticated;
