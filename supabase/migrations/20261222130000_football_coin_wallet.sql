create table if not exists public.game_football_rounds (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 bet bigint not null check (bet between 5 and 100),
 settled_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.game_football_rounds enable row level security;
revoke all on public.game_football_rounds from anon, authenticated;
create or replace function public.game_football_reserve(p_bet bigint)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_balance bigint; v_round uuid;
begin
 if auth.uid() is null or not public.game_is_active() then raise exception 'not_active'; end if;
 if p_bet not between 5 and 100 or p_bet%5<>0 then raise exception 'invalid_bet'; end if;
 select coins into v_balance from public.game_profiles where id=auth.uid() and status='active' for update;
 if not found or v_balance<p_bet then raise exception 'insufficient_coins'; end if;
 update public.game_profiles set coins=coins-p_bet,updated_at=now() where id=auth.uid() returning coins into v_balance;
 insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),-p_bet,'football_bet');
 insert into public.game_football_rounds(user_id,bet) values(auth.uid(),p_bet) returning id into v_round;
 return jsonb_build_object('round_id',v_round,'balance',v_balance);
end $$;
create or replace function public.game_football_settle(p_round uuid,p_multiplier numeric)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_round public.game_football_rounds%rowtype; v_balance bigint; v_payout bigint;
begin
 if auth.uid() is null or p_multiplier not in (0.3,0.5,1,2,4,8,25) then raise exception 'invalid_result'; end if;
 select * into v_round from public.game_football_rounds where id=p_round and user_id=auth.uid() for update;
 if not found or v_round.settled_at is not null then raise exception 'round_not_found_or_settled'; end if;
 v_payout:=floor(v_round.bet*p_multiplier)::bigint;
 update public.game_football_rounds set settled_at=now() where id=p_round;
 if v_payout>0 then
  update public.game_profiles set coins=coins+v_payout,updated_at=now() where id=auth.uid() returning coins into v_balance;
  insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),v_payout,'football_win');
 else select coins into v_balance from public.game_profiles where id=auth.uid(); end if;
 return jsonb_build_object('balance',v_balance,'payout',v_payout);
end $$;
create or replace function public.game_football_cancel(p_round uuid)
returns jsonb language plpgsql security definer set search_path=public as $$
declare v_round public.game_football_rounds%rowtype; v_balance bigint;
begin
 select * into v_round from public.game_football_rounds where id=p_round and user_id=auth.uid() for update;
 if not found or v_round.settled_at is not null then raise exception 'round_not_found_or_settled'; end if;
 update public.game_football_rounds set settled_at=now() where id=p_round;
 update public.game_profiles set coins=coins+v_round.bet,updated_at=now() where id=auth.uid() returning coins into v_balance;
 insert into public.game_coin_ledger(user_id,delta,reason) values(auth.uid(),v_round.bet,'football_refund');
 return jsonb_build_object('balance',v_balance);
end $$;
revoke all on function public.game_football_reserve(bigint) from public;
revoke all on function public.game_football_settle(uuid,numeric) from public;
revoke all on function public.game_football_cancel(uuid) from public;
grant execute on function public.game_football_reserve(bigint) to authenticated;
grant execute on function public.game_football_settle(uuid,numeric) to authenticated;
grant execute on function public.game_football_cancel(uuid) to authenticated;
