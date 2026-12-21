# Supabase room-creation smoke test - part 09

## Test setup
A previously created disposable test account was used to call room-related RPCs with a user-scoped access token. Credentials and tokens are not included.

## Results
1. game_create_room(p_bet=10, p_capacity=2, p_code=null, p_multiplier=null)
   - Returned HTTP 400 / PostgreSQL 23502.
   - Cause: game_rooms.code is NOT NULL, but the RPC insert attempted to use null.
   - The database error details exposed the attempted row; identifiers are omitted here.
2. game_room_snapshot called without a valid room ID
   - Returned HTTP 400 with not_room_member.
   - This is a downstream consequence of room creation failing; it is not an independent snapshot test.
3. hokm_create_room(p_entry_fee=10, p_target_hands=1)
   - Returned HTTP 400 with invalid_room_rules.
4. hokm_start_room called without a valid created room
   - Returned HTTP 400 with room_not_waiting.
5. hokm_get_state called without a valid room ID
   - Returned HTTP 400 with room_not_found.

## Findings / follow-up
- Fix game_create_room so a missing code is generated server-side, or make the parameter required and validate it. Do not rely on the client to provide a trusted unique room code; enforce uniqueness in the database.
- Inspect hokm_create_room's allowed target_hands and entry_fee rules before retrying. Do not guess valid values.
- Re-run the Hokm lifecycle only after a room is successfully created.
- These are diagnostic results, not source-code changes.