# Arena — clean shell

This repository contains only the account entry shell and the retained Supabase database migrations for account identity, email verification, central wallet and administrative wallet controls.

No game client, game artwork, game routes, game assets or legacy game interface is included.

## Frontend
Expo Router app. Authentication continues to use the existing Supabase Edge Function `username-auth`. The Supabase client persists the authenticated session.

## Database
The existing Supabase migration history is retained to avoid breaking the live account and wallet schema. Migration files are backend/database history; they are not included in the client bundle.

## Build
`cd frontend && npm install && npm run build:web`
