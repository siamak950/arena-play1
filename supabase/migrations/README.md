# Database migrations

No legacy game migrations are active in this folder.

The existing production Supabase schema and migration history are preserved remotely. Historical SQL has been moved to `../legacy_archive/` so it cannot be picked up as pending migration input by a future clean deployment.

Do not run `supabase db reset`, and do not push a fresh database until a verified baseline for Auth, profiles, central wallet, ledger, RLS and secure wallet RPCs has been created from the live project. Never delete or recreate production tables or user balances as part of game installation.
