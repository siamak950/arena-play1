# Supabase authenticated smoke test - part 08 (redacted)

## Test account
- A disposable test user was created successfully through the Supabase Admin Auth endpoint.
- Password, email address, user UUID, access token, and user metadata are intentionally not archived.
- Password login succeeded and returned an authenticated session.
- The authenticated user's game_profiles row was visible through a user-scoped request. The test profile had the player role and active status.
- The supplied shell output included test credentials. Rotate/delete the disposable test account after testing if it is no longer needed.

## RPC checks with the authenticated test session
These calls returned HTTP 200:
- game_is_active -> true
- game_get_global_multiplier -> numeric multiplier returned
- hokm_list_rooms -> empty list
- hokm_active -> true
- game_play_solo(p_cup=1) -> round response returned
- game_coin_shop_config -> configuration object returned

A user-scoped query for waiting game_rooms also returned room rows.

## Sensitive output omitted
The original diagnostic printed a bank card number from game_coin_shop_config. It is not reproduced here or stored in the repository. Treat payment details as private configuration and ensure only authorized admin workflows can retrieve or modify them.

## Test limitations
- HTTP 200 confirms these endpoints responded; it does not prove business rules, anti-cheat protections, authorization boundaries, or correct balance settlement.
- game_play_solo changed test-account state (the returned balance reflected a debit). Use disposable test accounts and verify the corresponding ledger/result rows.
- Repeat authorization tests with a second ordinary user and attempt cross-user reads/writes.