ALTER FUNCTION public.hokm_add_room_bots() SET search_path=pg_catalog,public;
REVOKE ALL ON FUNCTION public.hokm_add_room_bots() FROM PUBLIC,anon,authenticated;
REVOKE ALL ON FUNCTION public.hokm_bot_auto(uuid) FROM PUBLIC,anon,authenticated;
