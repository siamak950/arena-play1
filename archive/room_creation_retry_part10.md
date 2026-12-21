# Room creation retry - part 10

## Results using the disposable test account
- game_create_room with bet=10, capacity=2, a generated six-character code, and multiplier=4 returned HTTP 200 and a room identifier. The actual code and identifier are omitted.
- Existing hokm_rooms samples showed entry_fee=100 and target_hands=3.
- hokm_create_room(entry_fee=100, target_hands=3) returned insufficient_coins.
- hokm_create_room(entry_fee=100, target_hands=7) also returned insufficient_coins. This does not establish whether 7 is a valid target_hands value because the balance check may occur first.
- hokm_create_room(entry_fee=50, target_hands=3) returned HTTP 200 with a room code, seat, and room identifier. Identifiers are omitted.

## Findings
- game_create_room succeeds when a non-null room code is supplied. The previous failure was specifically caused by passing p_code=null.
- A Hokm room can be created with entry_fee=50 and target_hands=3 for this test account's available balance.
- The entry_fee=100 attempts were blocked by insufficient test-account coins, so they do not prove any target_hands validation behavior.

## Follow-up
Continue lifecycle testing on the successfully created disposable room: inspect state, join/start as appropriate, and verify debits and ledger rows. Avoid recording production identifiers or credentials.