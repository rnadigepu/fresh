# Runbook: incident response

**Triggers:** suspected data exposure, a wrong allergy suggestion reaching users, a leaked key, runaway AI spend, a store rejection that blocks users.

1. **Contain:** rotate the leaked key (`rotate-secrets.md`), switch the affected feature off with its feature flag, or lower the AI spend limit to zero.
2. **Tell the owner immediately**, with what is known and unknown.
3. **Assess:** which tables, which users, what time range (use `audit_log` and server logs; do not copy personal data into chat or tickets).
4. **Fix forward** with a PR and a test that would have caught it. Safety bugs (allergies) get a new permanent test.
5. **Notify** affected users and authorities where the law requires it (owner to take advice; rules vary by country).
6. **Record:** `docs/activity/` entry and, if a lasting change, a decision record.
