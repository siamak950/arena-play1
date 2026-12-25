-- Retire RPCs belonging to removed legacy games. These endpoints are not used by the current Arena Play client.
REVOKE EXECUTE ON FUNCTION public.baran_save_player(integer, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.baran_save_state(integer, jsonb) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_cancel(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_reserve(bigint) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_football_settle(uuid, numeric) FROM PUBLIC, anon, authenticated;

-- Keep manager RPCs available to signed-in clients only; each function enforces its manager/owner role internally.
REVOKE EXECUTE ON FUNCTION public.game_admin_activity_series() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_activity_series() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_live_metrics() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_live_metrics() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_managers() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_managers() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_moderation_snapshot() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_moderation_snapshot() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_remove_group_member(uuid, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_remove_group_member(uuid, uuid) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_review_moderation_case(bigint, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_review_moderation_case(bigint, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_search_users(text, integer, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_search_users(text, integer, integer) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_update_moderation_rule(text, boolean, integer, integer, text, integer) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_update_moderation_rule(text, boolean, integer, integer, text, integer) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_admin_user_detail(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_admin_user_detail(uuid) TO authenticated;

-- These player-facing helpers require a real signed-in Arena account.
REVOKE EXECUTE ON FUNCTION public.game_presence_ping() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_presence_ping() TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_report_client_error(text, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_report_client_error(text, text, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_submit_report(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_submit_report(uuid, text) TO authenticated;
REVOKE EXECUTE ON FUNCTION public.game_track_action(text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.game_track_action(text) TO authenticated;

-- Remove stale follow/unfollow RPCs with caller-supplied user IDs; the current client does not call these legacy endpoints.
REVOKE EXECUTE ON FUNCTION public.game_follow_counts(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_follow_user(uuid, uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_get_followers(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_get_following(uuid) FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.game_unfollow_user(uuid, uuid) FROM PUBLIC, anon, authenticated;

-- Event-trigger function is invoked by PostgreSQL's DDL event system, not through the client API.
REVOKE EXECUTE ON FUNCTION public.rls_auto_enable() FROM PUBLIC, anon, authenticated;
