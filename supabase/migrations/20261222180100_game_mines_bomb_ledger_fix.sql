create or replace function public.game_mines_finish(p_round uuid,p_score integer,p_bomb boolean)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_balance bigint; v_before bigint; v_round public.game_mines_rounds%rowtype;
begin
 if auth.uid() is null or p_score not between 0 and 207 or (p_bomb and p_score<>0) then raise exception 'invalid_result'; end if;
 select * into v_round from public.game_mines_rounds
 where id=p_round and user_id=auth.uid() and settled_at is null for update;
 if not found then raise exception 'round_not_found_or_settled'; end if;
 if p_bomb then
  select coins into v_before from public.game_profiles where id=auth.uid() for update;
  update public.game_profiles set coins=0,updated_at=now()
   where id=auth.uid() returning coins into v_balance;
  if v_before>0 then insert into public.game_coin_ledger(user_id,delta,reason,reference_id)
   values(auth.uid(),-v_before,'mines_bomb',p_round); end if;
 else
  update public.game_profiles set coins=coins+p_score,updated_at=now()
   where id=auth.uid() returning coins into v_balance;
  if p_score>0 then insert into public.game_coin_ledger(user_id,delta,reason,reference_id)
   values(auth.uid(),p_score,'mines_cashout',p_round); end if;
 end if;
 update public.game_mines_rounds set score=p_score,bomb=p_bomb,settled_at=now() where id=p_round;
 return jsonb_build_object('balance',v_balance,'score',p_score,'bomb',p_bomb);
end;
$$;