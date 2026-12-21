create or replace function public.game_finish_round(p_room uuid)
returns table(round_id uuid, winning_cup integer, winners uuid[])
language plpgsql security definer set search_path to 'public'
as $function$
declare r public.game_rooms%rowtype; rr public.game_rounds%rowtype;
outcome_value int; prize bigint; winner_ids uuid[]; loser_ids uuid[]; lost_total bigint;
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
prize:=floor(r.bet*r.multiplier);
if cardinality(winner_ids)>0 then update public.game_profiles set coins=coins+prize,updated_at=now() where id=any(winner_ids); insert into public.game_coin_ledger(user_id,delta,reason,reference_id) select unnest(winner_ids),prize,'game_prize',p_room; end if;
lost_total:=cardinality(loser_ids)::bigint*r.bet;
if lost_total>0 then update public.game_piggybanks set balance=balance+lost_total,updated_at=now() where bank_type='loss'; insert into public.game_piggybank_ledger(bank_type,delta,player_id,actor_id,reason) select 'loss',r.bet,user_id,user_id,'game_loss' from public.game_room_players where room_id=p_room and ready and cup<>outcome_value; end if;
update public.game_rounds set outcome=outcome_value,status='settled',settled_at=now() where id=rr.id;
delete from public.game_round_secrets s where s.round_id=rr.id;
update public.game_rooms set status='finished',finished_at=now() where id=p_room;
return query select rr.id,outcome_value,winner_ids;
end;
$function$;
