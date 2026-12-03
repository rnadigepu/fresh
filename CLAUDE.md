# Rules for Claude Code in this repo

Read `BRIEF.md`, `DESIGN.md`, `DECISIONS.md`, `WORKFLOWS.md` and `BUILD_PLAN.md` before doing anything. If they conflict with a request, say so and ask.

## How to work
- Work in milestones from `BUILD_PLAN.md`. Finish one, open a PR, then **stop for the owner's review**.
- One task per commit, one change per branch and PR. Never push to `main`.
- Use the PR template. Say what changed, why, and how you checked it. Be honest about what you did not check.
- Ask the owner about anything listed under "Open questions" in `DECISIONS.md`. Do not invent names, prices or data sources.
- Match the design in `DESIGN.md`. Use theme tokens; never hard-code colours.

## Architecture rules (see `ARCHITECTURE.md`)
- Business rules live in `packages/domain` only, pure and tested. No rules in screens or in SQL strings built in the app.
- Stock changes go through the append-only ledger and `post_ledger`. Never update or delete ledger rows.
- Model names, prices, limits and flags come from `packages/config`. Do not hard-code them.
- Recipe suggestions must pass `filterRecipes`; unknown allergen data is unsafe. Add a test for every new safety case.
- The starter code and schema were tested only in isolation. Run all tests first, report anything that fails, and never weaken a test to pass.
- Read `SECURITY.md` before touching auth, health data, photos or any policy.

## Activity log (required)
At the end of every session create `docs/activity/YYYY-MM-DD-topic.md` with: what was done, decisions made, what is next, PR links. Add `docs/decisions/NNNN-title.md` for major choices. Never include secrets, user data or health details.

## Safety rules
- Allergies and avoided foods must never appear in suggestions. Test this. Only exception: a dish the person searched for shows as normally made, always with the allergy warning (decision 0015).
- Never put the Claude API key or any secret in the app or in git. Server-side only.
- No medical claims. Calories and savings are estimates.
- Every schema change is a migration file.

## Commit format
`feat:`, `fix:`, `chore:`, `docs:`, `test:`. Keep messages short and specific.

End every commit message with:

```
Co-Authored-By: Claude <noreply@anthropic.com>
```

(The harness may add the exact model name and session link; keep whatever attribution it asks for.)

End every pull request description with:

```
Generated with Claude Code
```
