#!/usr/bin/env bash
set -euo pipefail
: "${SUPABASE_DB_URL:?Set SUPABASE_DB_URL to the database connection string}"
ROOT="${BACKUP_DIR:-$HOME/arena-backups}"
mkdir -p "$ROOT"
chmod 700 "$ROOT"
umask 077
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-acl --file "$ROOT/arena-$STAMP.dump"
find "$ROOT" -type f -name 'arena-*.dump' -mtime +14 -delete
echo "Backup written: $ROOT/arena-$STAMP.dump"
