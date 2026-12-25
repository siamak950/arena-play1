create table public.game_mines_rounds (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null references auth.users(id) on delete cascade,
 stake bigint not null default 20 check (stake=20),
 score integer not null default 0 check (score between 0 and 207),
 bomb boolean,
 created_at timestamptz not null default now(),
 settled_at timestamptz
);
alter table public.game_mines_rounds enable row level security;
revoke all on public.game_mines_rounds from anon, authenticated;
create unique index game_mines_one_active_round
 on public.game_mines_rounds(user_id) where settled_at is null;

create or replace function public.game_mines_start()
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_balance bigint; v_round uuid;
begin
 if auth.uid() is null or not public.game_is_active() then raise exception 'not_active'; end if;
 select coins into v_balance from public.game_profiles where id=auth.uid() and status='active' for update;
 if not found or v_balance<20 then raise exception 'insufficient_coins'; end if;
 insert into public.game_mines_rounds(user_id) values(auth.uid()) returning id into v_round;
 update public.game_profiles set coins=coins-20,updated_at=now() where id=auth.uid() returning coins into v_balance;
 insert into public.game_coin_ledger(user_id,delta,reason,reference_id)
 values(auth.uid(),-20,'mines_start',v_round);
 return jsonb_build_object('round_id',v_round,'balance',v_balance);
end;
$$;

create or replace function public.game_mines_finish(p_round uuid,p_score integer,p_bomb boolean)
returns jsonb language plpgsql security definer set search_path=public
as $$
declare v_balance bigint; v_round public.game_mines_rounds%rowtype;
begin
 if auth.uid() is null or p_score not between 0 and 207 or (p_bomb and p_score<>0) then raise exception 'invalid_result'; end if;
 select * into v_round from public.game_mines_rounds
 where id=p_round and user_id=auth.uid() and settled_at is null for update;
 if not found then raise exception 'round_not_found_or_settled'; end if;
 if p_bomb then
  update public.game_profiles set coins=0,updated_at=now()
   where id=auth.uid() returning coins into v_balance;
  insert into public.game_coin_ledger(user_id,delta,reason,reference_id)
   select auth.uid(),-coins,'mines_bomb',p_round from public.game_profiles where id=auth.uid() and coins<0;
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
revoke all on function public.game_mines_start() from public,anon;
revoke all on function public.game_mines_finish(uuid,integer,boolean) from public,anon;
grant execute on function public.game_mines_start() to authenticated;
grant execute on function public.game_mines_finish(uuid,integer,boolean) to authenticated;
