CREATE OR REPLACE FUNCTION public.hokm_choose_trump_partner(p_room uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public AS $$
DECLARE r public.hokm_rooms%rowtype; st public.hokm_private_state%rowtype;
 partner_card text;
BEGIN
 IF auth.uid() IS NULL OR NOT public.hokm_active() THEN RAISE EXCEPTION 'account_not_active'; END IF;
 SELECT * INTO r FROM public.hokm_rooms
  WHERE id=p_room AND status='choosing_trump' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'not_choosing_trump'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.hokm_players
   WHERE room_id=p_room AND user_id=auth.uid() AND seat=r.hakim_seat)
 THEN RAISE EXCEPTION 'not_hakim'; END IF;
 SELECT * INTO st FROM public.hokm_private_state WHERE room_id=p_room FOR UPDATE;
 partner_card:=st.hands->((r.hakim_seat+2)%4)->>2;
 IF partner_card IS NULL THEN RAISE EXCEPTION 'partner_card_unavailable'; END IF;
 PERFORM public.hokm_choose_trump(p_room,left(partner_card,1));
 RETURN jsonb_build_object('card',partner_card,'trump',left(partner_card,1));
END;
$$;

CREATE OR REPLACE FUNCTION public.hokm_leave_room(p_room uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public AS $$
DECLARE r public.hokm_rooms%rowtype; seat_no integer; uid uuid:=auth.uid();
BEGIN
 IF uid IS NULL OR NOT public.hokm_active() THEN RAISE EXCEPTION 'account_not_active'; END IF;
 SELECT * INTO r FROM public.hokm_rooms WHERE id=p_room FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'room_not_found'; END IF;
 SELECT seat INTO seat_no FROM public.hokm_players
  WHERE room_id=p_room AND user_id=uid FOR UPDATE;
 IF seat_no IS NULL THEN RAISE EXCEPTION 'not_room_member'; END IF;
 IF r.status='waiting' AND r.owner_id=uid THEN
  PERFORM public.hokm_cancel_room(p_room);
  RETURN jsonb_build_object('cancelled',true,'refunded',true);
 ELSIF r.status='waiting' THEN
  DELETE FROM public.hokm_players WHERE room_id=p_room AND user_id=uid;
  UPDATE public.game_profiles SET coins=coins+r.entry_fee,updated_at=now() WHERE id=uid;
  UPDATE public.hokm_rooms SET pot=GREATEST(0,pot-r.entry_fee) WHERE id=p_room;
  INSERT INTO public.game_coin_ledger(user_id,delta,reason,reference_id)
   VALUES(uid,r.entry_fee,'hokm_leave_refund',p_room);
  RETURN jsonb_build_object('left',true,'refunded',r.entry_fee);
 END IF;
 UPDATE public.hokm_players SET connected=false,last_seen=now()
  WHERE room_id=p_room AND user_id=uid;
 RETURN jsonb_build_object('left',true,'seat_kept',true);
END;
$$;
REVOKE ALL ON FUNCTION public.hokm_choose_trump_partner(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.hokm_leave_room(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hokm_choose_trump_partner(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hokm_leave_room(uuid) TO authenticated;
