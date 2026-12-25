-- Disable all old football-game RPCs. The current Arena Play client no longer exposes this game,
-- and the old settlement API accepted client-supplied outcomes.
REVOKE EXECUTE ON FUNCTION public.football_place_prediction(text, bigint, text, bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.football_settle_match(bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.football_void_match(bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_buy_pack(integer, integer[]) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_cancel(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_pending() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_reserve(bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_settle(uuid, numeric) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_settle(uuid, integer) FROM PUBLIC, anon, authenticated;

-- These legacy follow helpers are no longer called by the current client.
-- Pin their search path even while execution remains revoked.
ALTER FUNCTION public.game_follow_counts(uuid) SET search_path = pg_catalog, public;
ALTER FUNCTION public.game_follow_user(uuid, uuid) SET search_path = pg_catalog, public;
ALTER FUNCTION public.game_get_followers(uuid) SET search_path = pg_catalog, public;
ALTER FUNCTION public.game_get_following(uuid) SET search_path = pg_catalog, public;
ALTER FUNCTION public.game_unfollow_user(uuid, uuid) SET search_path = pg_catalog, public;
