# Environment and Supabase schema inspection - part 04

## Backend environment check
The later inspection ran from /app/backend and reported:
- SUPABASE_URL is configured.
- SUPABASE_SECRET_KEY is configured.
- SUPABASE_PUBLISHABLE_KEY is configured.
- The diagnostic printed a short secret-key prefix; it is intentionally omitted from this archive. Never store or expose key values in source control.

## Supabase REST schema response
- GET /rest/v1/ returned HTTP 200.
- The OpenAPI paths included these existing resources (inventory excerpt):
  - profiles
  - game_rounds
  - digital_market_orders
  - game_group_treasuries
  - game_direct_messages
  - football_predictions
  - game_chat_coin_requests
  - game_round_secrets
  - chance_group_players
  - chance_group_rooms
  - game_follows
  - orders
  - user_access
  - hokm_bot_seats
  - bot_settings
  - game_group_invites
  - game_lobby_chat_messages
  - inventory
  - game_spectators
  - game_private_messages
  - game_global_settings
  - football_wallets
  - game_piggybanks
  - game_chat_messages
  - activity_logs
  - game_coin_requests
  - game_coin_ledger
  - customer_sessions
  - hokm_private_state
  - game_coin_shop_settings
  - hokm_rooms
  - game_group_coin_requests
  - chance_game_predictions
  - game_group_members
  - products
  - config_change_requests
  - game_groups
  - game_announcements
  - game_group_coin_ledger
  - game_group_messages
  - customer_accounts
  - admin_accounts
  - hokm_players
  - game_piggybank_ledger
  - subscriptions
  - game_profiles
  - chance_admin_settings
  - chance_game_wallets
  - wallet_topups
  - game_multiplier_audit
  - wallets
  - game_rooms
  - game_room_players
  - digital_market_listings
  - chance_game_rounds
  - chance_admin_point_adjustments
  - game_group_game_invites
  - football_sync_state
  - football_matches
  - wallet_transactions
  - admin_sessions
- RPC endpoints observed included game_room_next_round, game_coin_shop_config, chance_group_predict, game_private_admin_inbox, football_void_match, hokm_bot_choose_trump, game_submit_bet, game_settle_round, game_private_snapshot, chance_claim_daily, hokm_create_room, game_send_room_message, game_join_room, hokm_choose_trump, game_piggybank_admin_snapshot, game_chat_transfer_coin, game_chat_delete_message, and game_private_unread_count.

## Theme inspection
The inspected frontend/src/theme.ts excerpt confirms:
- ThemeColors is derived from the light theme.
- defaultScheme is light.
- themes currently contains light only.
- setColorScheme, useTheme, and makeStyles helpers are present.
- Color tokens include brand, success, warning, error, info, border, and divider pairs.

## Security note
This file intentionally contains no URL, key, token, or credential values.