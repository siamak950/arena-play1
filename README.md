# ARENA PLAY

Persian RTL, dark-first game platform. This repository is the source-of-truth workspace for reconstructing Arena Play.

## Architecture
- Android-first Expo React Native client in `frontend/`.
- Telegram Mini App integration groundwork in `frontend/src/telegram.ts` and `backend/app/telegram.py`.
- FastAPI backend in `backend/`.
- Supabase Auth and PostgreSQL integration through server-side API.
- Priority games: Cup & Ball (توپ و لیوان) and Hokm (حکم).
- Ludo, Backgammon and Dice are future placeholders.

## Current repository contents
- Expo Router app scaffold with Persian dark menu and Cup & Ball local demo.
- Login screen and API helper scaffold.
- FastAPI health, login/register proxy, user, wallet and allowlisted RPC routes.
- Telegram Mini App initData signature verification helper.
- Backend health test and GitHub Actions workflow.
- Environment variable template. No credentials are committed.

## Not yet release-ready
- The previous Emergent workspace is inaccessible. Conversation records contain requirements, test findings and partial source fragments, not a complete export. This is a clean reconstruction, not a byte-for-byte backup.
- Supabase URL/keys and production hosting are not configured in this repository.
- Auth session persistence, registration UX, wallet balance, multiplayer room lifecycle, and complete Hokm turn/card logic still need implementation and integration tests.
- The previous Supabase RPC `game_finish_round` failed with `column reference round_id is ambiguous`. Its exact database definition/schema is required before safely writing a migration.
- Telegram initData verification helper exists but is not yet exposed as an authenticated production endpoint or connected to the bot.
- No APK or public Mini App deployment has been produced yet.

## Run locally
Backend:
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Frontend:
```bash
cd frontend
npm install
npx expo start
```

Copy `.env.example` to local environment files and configure the Supabase values. Keep the Supabase service-role key server-only. Configure production CORS with the exact deployed frontend origin.

## Release requirements
1. Configure Supabase and validate the schema/RPC contracts.
2. Complete persistent auth, wallet ledger, Cup multiplayer and Hokm gameplay.
3. Deploy backend and web client; configure Telegram Mini App URL and bot launch button.
4. Run automated and mobile-device tests.
5. Build and sign Android APK/AAB.