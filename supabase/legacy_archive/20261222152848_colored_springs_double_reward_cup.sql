create or replace function public.game_solo_cup_play(p_bet bigint,p_cup integer)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_target integer; v_balance bigint; v_win boolean; v_pick integer; v_prize bigint;
begin
 if auth.uid() is null or not public.game_is_active() then raise exception 'not_active'; end if;
 if p_cup not between 0 and 4 or p_bet not between 1 and 10000 then raise exception 'invalid_bet'; end if;
 select coins into v_balance from public.game_profiles where id=auth.uid() and status='active' for update;
 if not found or v_balance<p_bet then raise exception 'insufficient_coins'; end if;
 update public.game_profiles set coins=coins-p_bet,updated_at=now() where id=auth.uid();
 insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),-p_bet,'solo_cup_bet');
 v_pick:=floor(random()*100)::integer;
 if v_pick<8 then v_target:=2;
 else v_target:=case when v_pick<31 then 0 when v_pick<54 then 1 when v_pick<77 then 3 else 4 end; end if;
 v_win:=v_target=p_cup; v_prize:=case when p_cup=2 then p_bet*8 else p_bet*4 end;
 if v_win then
  update public.game_profiles set coins=coins+v_prize,updated_at=now() where id=auth.uid() returning coins into v_balance;
  insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),v_prize,'solo_cup_win');
 else select coins into v_balance from public.game_profiles where id=auth.uid(); end if;
 return jsonb_build_object('target',v_target,'won',v_win,'balance',v_balance,'payout',case when v_win then v_prize else 0 end);
end $$;
revoke all on function public.game_solo_cup_play(bigint,integer) from public,anon;
grant execute on function public.game_solo_cup_play(bigint,integer) to authenticated;

create or replace function public.game_baran_play(p_cup integer,p_ball_count integer,p_price bigint)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_balance bigint; v_targets integer[]; v_wins integer:=0; v_payout bigint:=0; v_total bigint;
begin
 if auth.uid() is null or not public.game_is_active() then raise exception 'not_active'; end if;
 if p_cup not between 0 and 4 or p_ball_count not between 1 and 50 or p_price not between 1 and 1000 then raise exception 'invalid_bet'; end if;
 v_total:=p_ball_count*p_price;
 select coins into v_balance from public.game_profiles where id=auth.uid() and status='active' for update;
 if not found or v_balance<v_total then raise exception 'insufficient_coins'; end if;
 update public.game_profiles set coins=coins-v_total,updated_at=now() where id=auth.uid();
 insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),-v_total,'baran_ball_purchase');
 select array_agg(t.target order by t.n) into v_targets from (
  select n,case when pick<8 then 2 when pick<31 then 0 when pick<54 then 1 when pick<77 then 3 else 4 end target
  from (select n,floor(random()*100)::integer pick from generate_series(1,p_ball_count) n) q
 ) t;
 select count(*) into v_wins from unnest(v_targets) t where t=p_cup;
 v_payout:=v_wins*p_price*case when p_cup=2 then 4 else 2 end;
 if v_payout>0 then
  update public.game_profiles set coins=coins+v_payout,updated_at=now() where id=auth.uid() returning coins into v_balance;
  insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),v_payout,'baran_ball_prize');
 else select coins into v_balance from public.game_profiles where id=auth.uid(); end if;
 return jsonb_build_object('targets',v_targets,'wins',v_wins,'payout',v_payout,'spent',v_total,'balance',v_balance);
end $$;
revoke all on function public.game_baran_play(integer,integer,bigint) from public,anon;
grant execute on function public.game_baran_play(integer,integer,bigint) to authenticated;

create or replace function public.game_start_round(p_room uuid)
returns uuid language plpgsql security definer set search_path=public as $$
declare r public.game_rooms%rowtype; total int; ready_count int; rid uuid; result_cup int; pick int;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 select * into r from public.game_rooms where id=p_room and status='waiting' for update;
 if not found then raise exception 'room_not_waiting'; end if;
 if r.owner_id<>auth.uid() then raise exception 'not_room_owner'; end if;
 select count(*),count(*) filter(where ready) into total,ready_count from public.game_room_players where room_id=p_room;
 if total<>r.capacity then raise exception 'room_not_full'; end if;
 if ready_count<>total then raise exception 'players_not_ready'; end if;
 pick:=floor(random()*1000)::integer;
 if pick<50 then result_cup:=4;
 else result_cup:=floor((pick-50)::numeric/105.5555556)::integer;
 if result_cup>=4 then result_cup:=result_cup+1; end if; end if;
 insert into public.game_rounds(room_id,round_no,status,seed_hash)
 values(p_room,coalesce((select max(round_no)+1 from public.game_rounds where room_id=p_room),1),'open',gen_random_uuid()::text)
 returning id into rid;
 insert into public.game_round_secrets(round_id,outcome) values(rid,result_cup);
 update public.game_rooms set status='playing',started_at=now() where id=p_room;
 return rid;
end $$;
revoke all on function public.game_start_round(uuid) from public,anon;
grant execute on function public.game_start_round(uuid) to authenticated;

create or replace function public.game_finish_round(p_room uuid)
returns table(round_id uuid,winning_cup integer,winners uuid[]) language plpgsql security definer set search_path=public as $$
declare r public.game_rooms%rowtype; rr public.game_rounds%rowtype; outcome_value int; prize bigint; winner_ids uuid[]; loser_ids uuid[]; lost_total bigint;
begin
 if not public.game_is_active() then raise exception 'not_active'; end if;
 select * into r from public.game_rooms where id=p_room and status='playing' for update;
 if not found then raise exception 'room_not_playing'; end if;
 if r.owner_id<>auth.uid() and not public.game_is_manager() then raise exception 'not_room_owner'; end if;
 select * into rr from public.game_rounds where room_id=p_room and status='open' order by round_no desc limit 1 for update;
 if not found then raise exception 'open_round_not_found'; end if;
 select s.outcome into outcome_value from public.game_round_secrets s where s.round_id=rr.id;
 if outcome_value is null then raise exception 'round_secret_missing'; end if;
 select coalesce(array_agg(user_id),'{}'::uuid[]) into winner_ids from public.game_room_players where room_id=p_room and ready and cup=outcome_value;
 select coalesce(array_agg(user_id),'{}'::uuid[]) into loser_ids from public.game_room_players where room_id=p_room and ready and cup<>outcome_value;
 prize:=floor(r.bet*r.multiplier*case when outcome_value=4 then 2 else 1 end);
 if cardinality(winner_ids)>0 then
  update public.game_profiles set coins=coins+prize,updated_at=now() where id=any(winner_ids);
  insert into public.game_coin_ledger(user_id,delta,reason,reference_id) select unnest(winner_ids),prize,'game_prize',p_room;
 end if;
 lost_total:=cardinality(loser_ids)::bigint*r.bet;
 if lost_total>0 then
  update public.game_piggybanks set balance=balance+lost_total,updated_at=now() where bank_type='loss';
  insert into public.game_piggybank_ledger(bank_type,delta,player_id,actor_id,reason)
  select 'loss',r.bet,user_id,user_id,'game_loss' from public.game_room_players where room_id=p_room and ready and cup<>outcome_value;
 end if;
 update public.game_rounds set outcome=outcome_value,status='settled',settled_at=now() where id=rr.id;
 delete from public.game_round_secrets s where s.round_id=rr.id;
 update public.game_rooms set status='finished',finished_at=now() where id=p_room;
 return query select rr.id,outcome_value,winner_ids;
end $$;
revoke all on function public.game_finish_round(uuid) from public,anon;
grant execute on function public.game_finish_round(uuid) to authenticated;