CREATE OR REPLACE FUNCTION public.hokm_get_state(p_room uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public AS $$
DECLARE r public.hokm_rooms%rowtype; seat_no integer;
 st public.hokm_private_state%rowtype; players jsonb;
BEGIN
 IF auth.uid() IS NULL OR NOT public.hokm_active() THEN RAISE EXCEPTION 'account_not_active'; END IF;
 SELECT * INTO r FROM public.hokm_rooms WHERE id=p_room;
 IF NOT FOUND THEN RAISE EXCEPTION 'room_not_found'; END IF;
 SELECT seat INTO seat_no FROM public.hokm_players WHERE room_id=p_room AND user_id=auth.uid();
 IF seat_no IS NULL THEN RAISE EXCEPTION 'not_room_member'; END IF;
 SELECT * INTO st FROM public.hokm_private_state WHERE room_id=p_room;
 SELECT COALESCE(jsonb_agg(item ORDER BY (item->>'seat')::integer),'[]'::jsonb)
 INTO players FROM (
  SELECT jsonb_build_object('seat',hp.seat,'user_id',hp.user_id,
   'username',gp.username,'display_name',gp.display_name,'team',hp.team,
   'connected',hp.connected,'is_bot',false,'coins',gp.coins,
   'avatar',gp.avatar_url,'count',COALESCE(jsonb_array_length(st.hands->hp.seat),0)) AS item
  FROM public.hokm_players hp JOIN public.game_profiles gp ON gp.id=hp.user_id
  WHERE hp.room_id=p_room
  UNION ALL
  SELECT jsonb_build_object('seat',b.seat,'user_id',NULL,'username',b.bot_name,
   'display_name',b.bot_name,'team',CASE WHEN b.seat IN (0,2) THEN 1 ELSE 2 END,
   'connected',true,'is_bot',true,'coins',0,'avatar',NULL,'count',0)
  FROM public.hokm_bot_seats b WHERE b.room_id=p_room
 ) all_players;
 RETURN jsonb_build_object(
  'room',jsonb_build_object('id',r.id,'code',r.code,'owner_id',r.owner_id,
   'status',r.status,'entry_fee',r.entry_fee,'target_hands',r.target_hands,
   'pot',r.pot,'hand_no',r.hand_no,'hakim_seat',r.hakim_seat,
   'trump_suit',r.trump_suit,'turn_seat',r.turn_seat,'trick_no',r.trick_no,
   'lead_suit',r.lead_suit,'trick_cards',r.trick_cards,
   'team1_hands',r.team1_hands,'team2_hands',r.team2_hands,
   'team1_matches',r.team1_matches,'team2_matches',r.team2_matches,
   'winner_team',r.winner_team),
  'players',players,'my_seat',seat_no,'my_hand',COALESCE(st.hands->seat_no,'[]'::jsonb)
 );
END;
$$;
REVOKE ALL ON FUNCTION public.hokm_get_state(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hokm_get_state(uuid) TO authenticated;
