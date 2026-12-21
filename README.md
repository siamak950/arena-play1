# Arena Play

Source archive for the Arena Play project.

## Architecture
- Frontend: Expo / React Native
- Backend: FastAPI
- Database and authentication: Supabase PostgreSQL / Auth
- Request flow: Expo app -> FastAPI -> Supabase

## Archive status
This repository is the designated archive for the code shared in ChatGPT.
Files are being added incrementally as source snippets are received and checked.
Incomplete SQL fragments and architecture notes are not production-ready.

## Directories
- `frontend/`: Expo / React Native application
- `backend/`: FastAPI service
- `database/`: SQL schema, migrations, and database notes
- `docs/`: architecture and setup documentation
- `games/`: game logic and screens
- `components/`: reusable UI components

## Security
Never commit Supabase secret/service-role keys, passwords, access tokens, or private credentials.
Keep secrets in server-side environment variables only.
