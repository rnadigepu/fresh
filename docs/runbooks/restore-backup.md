# Runbook: restore from backup

Practise this **before** launch and once a year. A backup you have never restored is a hope, not a backup.

1. Confirm point-in-time recovery (or daily backups) is enabled on the production Supabase project.
2. Decide the target time (just before the damage).
3. Restore into a **new** project first, never over production. Check row counts and a few households.
4. If the data is good, either switch the app to the restored project (new URL and keys, needs a build or remote config) or copy the missing rows back.
5. Write an activity log entry and a decision record on what happened and what prevents a repeat.
