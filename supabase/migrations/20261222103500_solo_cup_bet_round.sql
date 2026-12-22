create or replace function public.game_solo_cup_play(p_bet bigint,p_cup integer)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_target integer; v_balance bigint; v_win boolean;
begin
 if auth.uid() is null or not public.game_is_active() then raise exception 'not_active'; end if;
 if p_cup not between 0 and 4 or p_bet not between 1 and 10000 then raise exception 'invalid_bet'; end if;
 select coins into v_balance from game_profiles where id=auth.uid() and status='active' for update;
 if not found or v_balance<p_bet then raise exception 'insufficient_coins'; end if;
 update game_profiles set coins=coins-p_bet,updated_at=now() where id=auth.uid();
 insert into game_coin_ledger(user_id,delta,reason) values(auth.uid(),-p_bet,'solo_cup_bet');
 v_target:=floor(random()*5)::integer; v_win:=v_target=p_cup;
 if v_win then
  update game_profiles set coins=coins+(p_bet*4),updated_at=now() where id=auth.uid() returning coins into v_balance;
  insert into game_coin_ledger(user_id,delta,reason) values(auth.uid(),p_bet*4,'solo_cup_win');
 else select coins into v_balance from game_profiles where id=auth.uid(); end if;
 return jsonb_build_object('target',v_target,'won',v_win,'balance',v_balance,'payout',case when v_win then p_bet*4 else 0 end);
end $$;
revoke all on function public.game_solo_cup_play(bigint,integer) from public;
grant execute on function public.game_solo_cup_play(bigint,integer) to authenticated;