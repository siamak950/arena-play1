# ARENA PLAY

Persian RTL, dark-first game platform. This repository is the designated source-of-truth workspace for reconstructing and validating Arena Play.

## Target architecture
- Android-first Expo React Native client.
- Telegram Mini App entry point using the same game services.
- FastAPI backend.
- Supabase Auth and PostgreSQL.
- Persian RTL interface; Coins wallet.
- Priority games: Cup & Ball (توپ و لیوان) and Hokm (حکم).
- Ludo, Backgammon and Dice are future placeholders.

## Required features
- Email/password sign-in and registration.
- Persist sessions until explicit logout.
- Offline shell and menu; connection banner; disable online actions while offline; automatic recovery.
- Wallet balance and transaction ledger.
- Cup & Ball solo and multiplayer rooms by code.
- Hokm rooms, four seats, bots, trump selection and card play.
- Profile and logout confirmation.
- Server-side authorization and RPC allowlist. Never expose Supabase service-role secrets in the client.

## Known database defect
The Supabase RPC `game_finish_round` previously failed with
`column reference round_id is ambiguous`. Fix and test this database function before multiplayer Cup & Ball reveal is considered complete.

## Reconstruction status
The former Emergent workspace is no longer accessible. Conversation records contain requirements, test findings and partial source fragments, not a complete export of every source file. This workspace is therefore a clean reconstruction, not a byte-for-byte backup. Reconstructed files must be validated before release.

## Configuration and security
Use environment variables for backend and Supabase configuration. Never commit credentials, access tokens, test passwords, or service-role keys.
