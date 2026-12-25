CREATE OR REPLACE FUNCTION public.hokm_is_room_member(p_room uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER
SET search_path = pg_catalog, public
AS $$
 SELECT auth.uid() IS NOT NULL AND EXISTS (
   SELECT 1 FROM public.hokm_players hp
   WHERE hp.room_id=p_room AND hp.user_id=auth.uid()
 );
$$;
REVOKE ALL ON FUNCTION public.hokm_is_room_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.hokm_is_room_member(uuid) TO authenticated;

ALTER TABLE public.hokm_rooms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS hokm_rooms_member_read ON public.hokm_rooms;
CREATE POLICY hokm_rooms_member_read ON public.hokm_rooms
 FOR SELECT TO authenticated
 USING (public.hokm_active() AND (owner_id=auth.uid() OR public.hokm_is_room_member(id)));

DROP TRIGGER IF EXISTS hokm_room_bots_trigger ON public.hokm_rooms;

CREATE TABLE IF NOT EXISTS public.hokm_chat_messages (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 room_id uuid NOT NULL REFERENCES public.hokm_rooms(id) ON DELETE CASCADE,
 sender_id uuid NOT NULL REFERENCES public.game_profiles(id) ON DELETE CASCADE,
 body text NOT NULL CHECK (char_length(body) BETWEEN 1 AND 300),
 created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS hokm_chat_room_recent_idx
 ON public.hokm_chat_messages(room_id,id DESC);
ALTER TABLE public.hokm_chat_messages ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.hokm_chat_messages FROM anon,PUBLIC;
GRANT SELECT,INSERT ON public.hokm_chat_messages TO authenticated;
GRANT USAGE,SELECT ON SEQUENCE public.hokm_chat_messages_id_seq TO authenticated;
DROP POLICY IF EXISTS hokm_chat_member_read ON public.hokm_chat_messages;
CREATE POLICY hokm_chat_member_read ON public.hokm_chat_messages
 FOR SELECT TO authenticated
 USING (public.hokm_active() AND public.hokm_is_room_member(room_id));
DROP POLICY IF EXISTS hokm_chat_member_send ON public.hokm_chat_messages;
CREATE POLICY hokm_chat_member_send ON public.hokm_chat_messages
 FOR INSERT TO authenticated
 WITH CHECK (sender_id=auth.uid() AND public.hokm_active()
   AND public.hokm_is_room_member(room_id));

CREATE OR REPLACE FUNCTION public.hokm_join_room(p_code text)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public AS $$
DECLARE
 r public.hokm_rooms%rowtype; uid uuid:=auth.uid(); seat_no integer;
BEGIN
 IF uid IS NULL OR NOT public.hokm_active() THEN RAISE EXCEPTION 'account_not_active'; END IF;
 SELECT * INTO r FROM public.hokm_rooms
  WHERE code=upper(trim(p_code)) AND status='waiting' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'room_not_found_or_started'; END IF;
 SELECT seat INTO seat_no FROM public.hokm_players
  WHERE room_id=r.id AND user_id=uid;
 IF seat_no IS NOT NULL THEN
  RETURN jsonb_build_object('room_id',r.id,'code',r.code,'seat',seat_no);
 END IF;
 SELECT s INTO seat_no FROM generate_series(0,3) AS s
  WHERE NOT EXISTS (SELECT 1 FROM public.hokm_players hp
    WHERE hp.room_id=r.id AND hp.seat=s) ORDER BY s LIMIT 1;
 IF seat_no IS NULL THEN RAISE EXCEPTION 'room_full'; END IF;
 UPDATE public.game_profiles SET coins=coins-r.entry_fee,updated_at=now()
  WHERE id=uid AND coins>=r.entry_fee;
 IF NOT FOUND THEN RAISE EXCEPTION 'insufficient_coins'; END IF;
 INSERT INTO public.hokm_players(room_id,user_id,seat) VALUES(r.id,uid,seat_no);
 UPDATE public.hokm_rooms SET pot=pot+r.entry_fee WHERE id=r.id;
 INSERT INTO public.game_coin_ledger(user_id,delta,reason,reference_id)
  VALUES(uid,-r.entry_fee,'hokm_entry',r.id);
 RETURN jsonb_build_object('room_id',r.id,'code',r.code,'seat',seat_no);
END;
$$;

CREATE OR REPLACE FUNCTION public.hokm_start_room(p_room uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER
SET search_path = pg_catalog, public AS $$
DECLARE
 r public.hokm_rooms%rowtype; n integer; deck text[];
 h jsonb:='[[],[],[],[]]'::jsonb;
 i integer; j integer; k integer; hakim integer;
BEGIN
 IF auth.uid() IS NULL OR NOT public.hokm_active() THEN RAISE EXCEPTION 'account_not_active'; END IF;
 SELECT * INTO r FROM public.hokm_rooms
  WHERE id=p_room AND status='waiting' FOR UPDATE;
 IF NOT FOUND THEN RAISE EXCEPTION 'room_not_waiting'; END IF;
 IF r.owner_id<>auth.uid() THEN RAISE EXCEPTION 'not_room_owner'; END IF;
 SELECT count(*)::integer INTO n FROM public.hokm_players WHERE room_id=p_room;
 IF n<>4 THEN RAISE EXCEPTION 'need_four_players'; END IF;
 SELECT array_agg(card ORDER BY random()) INTO deck FROM (
  SELECT suits.s||ranks.v AS card
  FROM unnest(ARRAY['S','H','D','C']) AS suits(s)
  CROSS JOIN unnest(ARRAY['2','3','4','5','6','7','8','9','T','J','Q','K','A']) AS ranks(v)
 ) q;
 FOR i IN 1..4 LOOP
  FOR j IN 1..5 LOOP
   k:=(i-1)*5+j;
   h:=jsonb_set(h,ARRAY[(i-1)::text],(h->(i-1))||jsonb_build_array(deck[k]));
  END LOOP;
 END LOOP;
 INSERT INTO public.hokm_private_state(room_id,hands,deck)
  VALUES(p_room,h,to_jsonb(deck[21:52]))
  ON CONFLICT(room_id) DO UPDATE SET hands=EXCLUDED.hands,deck=EXCLUDED.deck,
   disconnect_since='{}'::jsonb,auto_play='{}'::jsonb;
 hakim:=floor(random()*4)::integer;
 UPDATE public.hokm_rooms SET status='choosing_trump',hand_no=1,
  dealer_seat=(r.dealer_seat+1)%4,hakim_seat=hakim,turn_seat=hakim,
  trump_suit=NULL,trick_no=0,lead_suit=NULL,trick_cards='[]'::jsonb,
  team1_hands=0,team2_hands=0,started_at=now() WHERE id=p_room;
 RETURN jsonb_build_object('status','choosing_trump','hakim_seat',hakim);
END;
$$;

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
  SELECT jsonb_build_object('seat',hp.seat,'username',gp.username,
   'display_name',gp.display_name,'team',hp.team,'connected',hp.connected,
   'is_bot',false,'coins',gp.coins,'avatar',gp.avatar_url,
   'count',COALESCE(jsonb_array_length(st.hands->hp.seat),0)) AS item
  FROM public.hokm_players hp JOIN public.game_profiles gp ON gp.id=hp.user_id
  WHERE hp.room_id=p_room
  UNION ALL
  SELECT jsonb_build_object('seat',b.seat,'username',b.bot_name,
   'display_name',b.bot_name,'team',CASE WHEN b.seat IN (0,2) THEN 1 ELSE 2 END,
   'connected',true,'is_bot',true,'coins',0,'avatar',NULL,'count',0)
  FROM public.hokm_bot_seats b WHERE b.room_id=p_room
 ) all_players;
 RETURN jsonb_build_object(
  'room',jsonb_build_object('id',r.id,'code',r.code,'status',r.status,
   'entry_fee',r.entry_fee,'target_hands',r.target_hands,'pot',r.pot,
   'hand_no',r.hand_no,'hakim_seat',r.hakim_seat,'trump_suit',r.trump_suit,
   'turn_seat',r.turn_seat,'trick_no',r.trick_no,'lead_suit',r.lead_suit,
   'trick_cards',r.trick_cards,'team1_hands',r.team1_hands,'team2_hands',r.team2_hands,
   'team1_matches',r.team1_matches,'team2_matches',r.team2_matches,'winner_team',r.winner_team),
  'players',players,'my_seat',seat_no,'my_hand',COALESCE(st.hands->seat_no,'[]'::jsonb)
 );
END;
$$;

REVOKE ALL ON FUNCTION public.hokm_join_room(text) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.hokm_start_room(uuid) FROM PUBLIC,anon;
REVOKE ALL ON FUNCTION public.hokm_get_state(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.hokm_join_room(text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hokm_start_room(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION public.hokm_get_state(uuid) TO authenticated;

ALTER PUBLICATION supabase_realtime ADD TABLE public.hokm_rooms;
ALTER PUBLICATION supabase_realtime ADD TABLE public.hokm_chat_messages;
