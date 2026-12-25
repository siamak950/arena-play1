create or replace function public.game_room_snapshot(p_room uuid) returns jsonb
language plpgsql stable security definer set search_path to 'public' as $$
declare result jsonb;
begin
if not public.game_is_active() then raise exception 'not_active'; end if;
if not exists(select 1 from public.game_room_players rp where rp.room_id=p_room and rp.user_id=auth.uid()) then raise exception 'not_room_member'; end if;
select jsonb_build_object('room',jsonb_build_object('id',r.id,'code',r.code,'owner_id',r.owner_id,'capacity',r.capacity,'bet',r.bet,'multiplier',r.multiplier,'status',r.status,'created_at',r.created_at),
'players',coalesce((select jsonb_agg(jsonb_build_object('user_id',rp.user_id,'username',p.username,'role',p.role,'cup',case when r.status='finished' or rp.user_id=auth.uid() then rp.cup else null end,'ready',rp.ready) order by rp.joined_at) from public.game_room_players rp join public.game_profiles p on p.id=rp.user_id where rp.room_id=r.id),'[]'::jsonb),
'round',(select jsonb_build_object('id',gr.id,'round_no',gr.round_no,'status',gr.status,'winning_cup',case when gr.status='settled' then gr.outcome else null end,'winners',case when gr.status='settled' then coalesce((select jsonb_agg(rp.user_id) from public.game_room_players rp where rp.room_id=r.id and rp.ready and rp.cup=gr.outcome),'[]'::jsonb) else '[]'::jsonb end) from public.game_rounds gr where gr.room_id=r.id order by gr.round_no desc limit 1))
into result from public.game_rooms r where r.id=p_room;
if result is null then raise exception 'room_not_found'; end if;
return result;
end; $$;