# Backups and restore

The free Supabase plan has no point-in-time recovery, so Health.AI keeps its own
nightly, encrypted backups with GitHub Actions (`.github/workflows/backup.yml`).

## What is backed up

Every night at about 02:10 India time the workflow dumps the whole database
(roles, schema and data, including `auth.users` so accounts and passwords
survive), encrypts it with AES-256 using `BACKUP_PASSPHRASE`, and stores it as
a workflow artifact for 90 days. The repository is public, so only the
encrypted file is ever uploaded.

## Set it up (once)

1. Supabase dashboard > **Connect** > **Session pooler**: copy the URI and put
   your database password in place of `[YOUR-PASSWORD]`. (GitHub runners have no
   IPv6, so the direct connection won't work.)
2. GitHub > repository **Settings > Secrets and variables > Actions > New
   repository secret**:
   - `SUPABASE_DB_URL` = that connection string
   - `BACKUP_PASSPHRASE` = a long random passphrase (at least 20 characters).
     Save it in a password manager. Lose it and the backups can't be opened.
3. **Actions > Database backup > Run workflow** once, and check it finishes green
   with an artifact attached.

## Restore

1. Download the artifact (Actions > Database backup > a run > Artifacts) and unzip it.
2. Decrypt and unpack:
   ```bash
   gpg --decrypt health-ai-db-YYYY-MM-DDTHHMM.tar.gz.gpg | tar -xzf -
   ```
3. Restore into a **new, empty** Supabase project (safest) with its session pooler URI:
   ```bash
   psql --single-transaction --variable ON_ERROR_STOP=1 \
     --file backup/roles.sql --file backup/schema.sql \
     --command 'SET session_replication_role = replica' \
     --file backup/data.sql --dbname "postgresql://..."
   ```
4. Point Vercel's `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   at the new project, set its Auth URL settings and SMTP again, and redeploy.

To bring back a single person's rows instead, restore into a scratch project and
copy just those rows across with SQL.

## Test it

Restore the latest backup into a throwaway free project every few months. A
backup that has never been restored is only a hope.
