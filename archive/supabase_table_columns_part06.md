# Supabase table column inventory - part 06

The following column lists were returned by the REST OpenAPI inspection:

- game_rooms: id, code, owner_id, capacity, status, bet, multiplier, created_at, started_at, finished_at
- game_room_players: room_id, user_id, cup, ready, joined_at
- game_rounds: id, room_id, round_no, outcome, status, seed_hash, created_at, settled_at
- game_coin_ledger: id, user_id, delta, reason, reference_id, created_at
- hokm_rooms: id, code, owner_id, status, entry_fee, target_hands, pot, hand_no, dealer_seat, hakim_seat, trump_suit, turn_seat, trick_no, lead_suit, trick_cards, team1_hands, team2_hands, team1_matches, team2_matches, winner_team, created_at, started_at, finished_at
- hokm_players: room_id, user_id, seat, team, connected, last_seen, is_bot, bot_name
- hokm_private_state: room_id, hands, deck, disconnect_since, auto_play
- game_round_secrets: round_id, outcome, created_at
- profiles: id, telegram_id, first_name, last_name, username, created_at

Note: column inventory only. Constraints, types, defaults, indexes, RLS policies, and grants have not been verified.