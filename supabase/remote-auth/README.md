# Hosted auth settings

`supabase/config.jsonc` here declares only the sign-in email templates, so pushing it changes nothing else.

    npx supabase config diff --workdir supabase/remote-auth --remote=<project-ref>
    npx supabase config push --workdir supabase/remote-auth --remote=<project-ref>

Never push `supabase/config.jsonc` (local-dev defaults) to a hosted project.
