# Room state and start smoke test - part 11

## Results
### Cup / standard room
- game_room_snapshot returned HTTP 200. Room was waiting, capacity 2, bet 10, multiplier 4; one player was present and no round existed. Identifiers and room code are omitted.
- game_place_bet returned HTTP 403: permission denied for function game_place_bet.
- game_start_round returned HTTP 400: room_not_full. This is expected with only one player in a two-player room; start was not successful.

### Hokm room
- hokm_get_state returned HTTP 200. The room was waiting with entry_fee 50 and target_hands 3. It showed one human player and three bots, with the human at seat 0.
- hokm_start_room returned HTTP 200 and status choosing_trump, with hakim_seat 0.

## Findings / follow-up
- Review grants and intended call path for game_place_bet. Do not grant broad execution access without checking the RPC's authorization and server-side validation.
- Cup start requires the room to be full; test joining a second authorized test account before retrying.
- Hokm room start works with the observed one-human-plus-three-bot setup. Continue testing trump selection, dealing, legal moves, settlement, and ledger consistency.
- No credentials, access tokens, or production identifiers are included.