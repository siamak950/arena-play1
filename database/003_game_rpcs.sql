create or replace function public.join_room_and_debit(p_actor uuid, p_room uuid)
returns public.game_rooms language plpgsql security definer set search_path = '' as $$
declare r public.game_rooms;
begin
  select * into r from public.game_rooms where id = p_room for update;
  if not found or r.status <> 'waiting' or r.player_id is not null
    or r.host_id = p_actor then raise exception 'room unavailable'; end if;
  update public.coin_balances set balance = balance - r.stake, updated_at = now()
    where user_id = p_actor and balance >= r.stake;
  if not found then raise exception 'insufficient balance'; end if;
  update public.game_rooms set player_id = p_actor, status = 'playing'
    where id = p_room returning * into r;
  insert into public.transactions(user_id, amount, kind, room_id)
    values (p_actor, -r.stake, 'game_stake', p_room);
  return r;
end; $$;

create or replace function public.settle_game(
  p_actor uuid, p_room uuid, p_winner uuid, p_payout bigint)
returns public.game_results language plpgsql security definer set search_path = '' as $$
declare r public.game_rooms; out_result public.game_results;
begin
  select * into r from public.game_rooms where id = p_room for update;
  if not found or r.status <> 'playing'
    or p_actor not in (r.host_id, r.player_id)
    or p_winner not in (r.host_id, r.player_id)
    or p_payout <= 0 then raise exception 'invalid settlement'; end if;
  if exists (select 1 from public.game_results where room_id = p_room)
    then raise exception 'already settled'; end if;
  update public.coin_balances set balance = balance + p_payout, updated_at = now()
    where user_id = p_winner;
  insert into public.transactions(user_id, amount, kind, room_id)
    values (p_winner, p_payout, 'game_payout', p_room);
  update public.game_rooms set status = 'finished' where id = p_room;
  insert into public.game_results(room_id, winner_id, payout)
    values (p_room, p_winner, p_payout) returning * into out_result;
  return out_result;
end; $$;

-- Do not expose these RPCs to unauthenticated/user Data API callers.
revoke execute on function public.create_room_and_debit(uuid,bigint)
  from public, anon, authenticated;
revoke execute on function public.join_room_and_debit(uuid,uuid)
  from public, anon, authenticated;
revoke execute on function public.settle_game(uuid,uuid,uuid,bigint)
  from public, anon, authenticated;
grant execute on function public.create_room_and_debit(uuid,bigint) to service_role;
grant execute on function public.join_room_and_debit(uuid,uuid) to service_role;
grant execute on function public.settle_game(uuid,uuid,uuid,bigint) to service_role;

-- Security note: pin search_path, schema-qualify objects, verify participants,
-- and grant EXECUTE only to the backend service role.