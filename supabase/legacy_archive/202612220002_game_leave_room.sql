create or replace function public.game_leave_room(p_room uuid) returns void
language plpgsql security definer set search_path to 'public' as $$
declare r public.game_rooms%rowtype; p public.game_room_players%rowtype; next_owner uuid;
begin
if not public.game_is_active() then raise exception 'not_active'; end if;
select * into r from public.game_rooms where id=p_room for update;
if not found then raise exception 'room_not_found'; end if;
if r.status='playing' then raise exception 'round_in_progress'; end if;
select * into p from public.game_room_players where room_id=p_room and user_id=auth.uid() for update;
if not found then raise exception 'not_room_member'; end if;
if r.status='waiting' and p.ready then update public.game_profiles set coins=coins+r.bet,updated_at=now() where id=auth.uid();
insert into public.game_coin_ledger(user_id,delta,reason,reference_id) values(auth.uid(),r.bet,'game_bet_refund',p_room); end if;
if r.owner_id=auth.uid() then select user_id into next_owner from public.game_room_players where room_id=p_room and user_id<>auth.uid() order by joined_at limit 1 for update;
if next_owner is null then delete from public.game_rooms where id=p_room; return; end if;
update public.game_rooms set owner_id=next_owner where id=p_room; end if;
delete from public.game_room_players where room_id=p_room and user_id=auth.uid();
end; $$;
revoke all on function public.game_leave_room(uuid) from public,anon;
grant execute on function public.game_leave_room(uuid) to authenticated;