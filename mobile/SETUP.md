# Mobile app setup

```bash
npx create-expo-app mobile --template blank-typescript
cd mobile
npx expo install expo-secure-store
```

Copy `.env.example` to `.env` and set `EXPO_PUBLIC_API_URL` to the FastAPI
server address. On a physical phone, use the computer's LAN IP, not localhost.

The Expo client communicates only with FastAPI. It must not install
`@supabase/supabase-js`, contain a Supabase URL/key, or call Supabase directly.
Only the API URL is exposed through an `EXPO_PUBLIC_` variable.

## Session handling

Store the session in Expo SecureStore. The production client still needs a
refresh-once flow: after a 401, read the refresh token, call `/auth/refresh`,
replace the stored session, and retry the original request once. If refresh
fails, clear the session and sign the user out. Never log access or refresh
tokens.

## Testing checklist

1. Run the database migration twice; confirm intended idempotency and that the
   signup trigger creates exactly one profile and balance row.
2. Test signup with email confirmation enabled. Confirm no session is returned
   before verification, then sign in after confirmation.
3. Test wrong password, expired/malformed token, and missing Authorization.
   Protected endpoints must return 401.
4. Inspect the Expo bundle and network calls. It should contain only
   `EXPO_PUBLIC_API_URL`, and all API calls should target FastAPI.
5. Confirm `SUPABASE_SECRET_KEY` is absent from mobile output and API responses.
