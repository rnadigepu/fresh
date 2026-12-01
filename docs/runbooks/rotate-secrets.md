# Runbook: rotate secrets

- **AI key leaked or suspected:** create a new key in the provider console, `supabase secrets set ANTHROPIC_API_KEY=...`, redeploy functions, then revoke the old key.
- **Supabase anon key:** public by design; protected by RLS. If RLS was wrong, fix the policy first.
- **Service-role key:** treat as a master key. Rotate in the Supabase dashboard, redeploy functions, check `audit_log` for misuse.
- **EXPO_TOKEN, store credentials, GitHub secrets:** revoke and recreate; update GitHub environments.
- After any rotation: confirm the app and functions still work on staging, then production; write an activity log entry (no secret values).
