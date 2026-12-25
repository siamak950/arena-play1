# Isolated game drop-zone

Place the new, self-contained game file(s) in this directory only.

- HTML entry: `frontend/public/game/index.html`
- The game must not import files from old game folders or depend on old game routes.
- Keep the original game graphics, controls, animation and gameplay logic unchanged.
- The only permitted Arena integration is the authenticated account identity and central wallet.
- Read the signed-in user's balance from `game_profiles.coins` through the authenticated Supabase client.
- Never change balances from browser JavaScript. Every debit, refund, prize and payout must use a dedicated server-side RPC with authorization, atomic balance update and a `game_coin_ledger` record.
- Do not use any legacy game RPC, localStorage wallet, browser-token identity or client-side coin arithmetic.
- Do not modify Supabase production schema or migration history while importing the game.

The game is not installed yet. This folder is only the isolated destination for the new file.
