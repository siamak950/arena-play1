# Hokm production operations

## Current architecture
The current Arena Hokm client uses Supabase Auth, Postgres RPCs and Supabase Realtime. It does **not** use the old standalone Node wallet in `hokm_game.js`. Do not run the old `hokm_server.js` beside this build: it creates browser-token identities, keeps a separate local wallet, and contains a free 1,000-coin top-up path. The Arena build reads `game_profiles.coins` and settles entries/prizes through server-side database functions and `game_coin_ledger`.

The static client is published by GitHub Pages over HTTPS. Supabase supplies authentication, the database and Realtime. Therefore PM2 and a separate VPS WebSocket process are not required for this architecture. A custom domain can be attached to GitHub Pages; keep HTTPS enabled.

## Implemented in this change
- Supabase username/password accounts remain the single sign-in source. Native WebView and the web iframe receive the signed-in Arena session.
- Match history is recorded automatically when a room changes to `finished`.
- Friends/following are stored in `game_follows`; the Hokm UI now exposes search, follow/unfollow and match history.
- The manager-only Hokm page uses the same Arena password account and server-side role checks.
- Managers can inspect active rooms, cancel waiting rooms with entry-fee refunds, publish an announcement and enable maintenance mode.
- Maintenance and suspended-account write guards are enforced in Postgres, not just in the browser.

## Deployment
1. Merge the reviewed branch into the site's deployment branch.
2. Wait for the GitHub Pages workflow to publish `frontend/public`.
3. Confirm `/arena-play1/hokm_online.html` loads and that the browser iframe receives the Arena session.
4. Open `/arena-play1/hokm_admin.html` using an active manager/owner account.
5. Never add a Supabase service-role/secret key to frontend files, GitHub Pages, or a mobile build.

## Four-account and reconnect acceptance test
The live test requires four distinct active Arena accounts and four separate browsers/devices. Create a room with account 1, join with accounts 2-4, start it as the owner, play until the match finishes, and confirm:
- each account sees the same server wallet balance in Arena and Hokm;
- entry and prize entries appear in `game_coin_ledger`;
- all four accounts receive a row in `hokm_match_history`;
- a disconnected account can reopen the game and recover its room from the persisted room id;
- chat and sticker events arrive on the other clients;
- a suspended account cannot mutate a room;
- maintenance mode blocks player writes while manager access remains available.

Do not run a live four-account test against customer balances. Use dedicated test accounts with a small test entry fee.

## Backups
A daily GitHub Actions workflow is included. Add the `SUPABASE_DB_URL` database connection string as a repository Actions secret to activate it; artifacts are retained for 14 days. You can also run `scripts/backup-supabase.sh` from a trusted host with the same variable configured. Store long-term backups outside the web root and off-host. Verify restores periodically. Supabase's managed backup frequency/retention depends on the project's plan; this script is an additional export, not a substitute for provider backups.

## Capacity and millions of users
No millions-of-concurrent-users claim is made. The current deployment has not undergone a load test. Start with staged k6 tests against a staging project, monitor Supabase Realtime concurrent connections, Postgres CPU/IO, query latency, connection pool saturation and API errors, then increase limits/compute based on measurements. At larger scale, introduce a dedicated realtime gateway, Redis for ephemeral presence/rate limits, queue-based background work, and multiple stateless gateway instances behind a load balancer. Do not add these costs before a measured bottleneck justifies them.

## Not verified here
Four physical devices, a real disconnection/reconnection cycle, full match completion with real players, and high-concurrency limits cannot be certified without four test accounts/devices and a staging load-test environment. The existing production database game functions currently expose standard suit trump only; out-of-turn, sars, nars and tak-nars need a separate rules-engine change before those specific cases can pass acceptance.
