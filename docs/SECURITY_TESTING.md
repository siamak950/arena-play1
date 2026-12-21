# Security and integrity testing

## Atomic money tests

- Create and join with sufficient balance.
- Reject zero, negative, and over-limit stakes.
- Reject insufficient funds.
- Run two concurrent joins and verify only one succeeds.
- Verify each debit has exactly one ledger row.

## Settlement tests

- Accept only room participants as actor/winner.
- Reject a second settlement.
- Verify exactly one payout, one result, and one ledger credit.
- Verify the room ends with status `finished`.

## Authorization tests

- User A must not read user B's `/me`, transactions, or room data.
- Never rely only on a client-supplied ID.
- Test RLS independently with a user-scoped Data API client.

## Automation

Use pytest/TestClient with a test project or mocked Supabase boundary. Run a
small live integration suite only against disposable test users and rooms.
Add a concurrency test for every future balance-changing RPC.

## Smoke tests

```bash
curl -s -X POST http://localhost:8000/auth/signup \
  -H 'content-type: application/json' \
  -d '{"email":"a@example.com","password":"correct horse battery staple"}'

curl -s -X POST http://localhost:8000/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"a@example.com","password":"correct horse battery staple"}'

curl -s -X GET http://localhost:8000/me \
  -H "Authorization: Bearer $ACCESS_TOKEN"
```

## Common pitfalls and security requirements

- Keep the Supabase secret key only in the FastAPI secret manager. Rotate it
  immediately if exposed.
- Decoding JWT JSON is not verification. Use verified claims or get_user(token),
  and reject expired or invalid signatures.
- The mobile app calls only FastAPI, never Supabase directly.
- Service-role queries bypass RLS. Enforce actor/ownership checks in FastAPI
  and again inside every security-definer RPC.
- Pin a security-definer function's search_path to empty and fully qualify
  object names.
- Store coins as integer smallest units (bigint). Use database checks, row
  locks, and one atomic RPC, never application-level read-then-write.
- Make settlement idempotent (unique game_results.room_id); consider an
  idempotency key for room creation.
- Signup may return no session while email confirmation is pending.
- On a physical phone, use the development machine's LAN IP or reachable
  HTTPS tunnel, not localhost. Restrict CORS to actual web origins.
- Revoke broad default PUBLIC RPC grants; grant execution only to required roles.

The database must remain authoritative for balances, ledger entries, room state,
and settlement. Auth token verification belongs at the API boundary, and
elevated credentials stay server-side.
