# Supabase live-data smoke inspection - part 07

## Auth configuration
- Email auto-confirm setting returned: false.
- Signup flow should therefore handle the expected no-session response until the user confirms their email.

## Live REST checks
The following endpoints returned successful sample responses from the configured Supabase project:
- game_profiles
- game_rooms
- game_rounds
- hokm_rooms
- hokm_private_state
- game_coin_ledger
- game_global_settings

The output showed existing records in these tables. Individual user identifiers, usernames, room codes, balances, ledger entries, and private Hokm card hands are deliberately excluded from this archive.

## Observed data shape / behavior
- game_rooms includes waiting rooms and fields for capacity, bet, multiplier, and lifecycle timestamps.
- game_rounds includes round number, outcome, status, seed hash, and settlement timestamps.
- hokm_rooms can be in choosing_trump status and stores entry fee, target hands, trick cards, and trump suit.
- hokm_private_state contains private player-hand state. Never expose this data through public room snapshots.
- game_coin_ledger records signed integer deltas and reasons such as game bet and game prize.
- game_global_settings stores a global multiplier and update metadata.

## Important implementation notes
- Treat all live sample data as private. Do not copy production user data, tokens, identifiers, private game state, or balances into source control.
- The successful REST responses confirm endpoint reachability, not correctness of authorization or RLS.
- Verify RLS, RPC grants, and per-user access separately using non-owner test accounts.