# Working in this repository

Every agent reads this file at the start of a session. Keep it short: a rule
belongs here only if breaking it has caused a problem, or would be costly.

## Before you start
1. Read `docs/spec.md` (what we are building), `docs/profile.md` (how this type
   of project is built and checked) and `docs/decisions.md` (what is already
   settled, and why).
2. Read the issue you were given. If its goal or acceptance criteria are
   missing or contradict the spec, ask in the issue and stop.
3. If the spec on `main` still says Draft, only work on the spec itself.

## Commands
- `scripts/setup` installs everything from a clean machine.
- `scripts/verify` is the only definition of "works". Run it before every push.

## How work moves
- One issue, one branch, one pull request.
- Stay inside the issue. If you find other problems, open a new issue.
- Commit and push often. Your workspace can disappear; GitHub does not.
- In the pull request, say what changed, link the issue, and paste the
  `scripts/verify` summary.
- Before asking for a merge, have the `reviewer` agent check your branch. Fix
  what it finds, then paste its final verdict in the pull request, unedited.

## Roles
- **Director**: talks to the human, maintains the spec and decisions, writes
  issues, assigns work. Does not write product code. See `docs/director.md`.
- **Worker**: completes one issue. Does not talk to other workers.
- **Reviewer**: checks a pull request it did not write. Does not fix it.
- **Human**: decides, and merges.

## When you are stuck
- After 3 failed attempts at the same problem, stop. Report what you tried and
  what you think is wrong.
- If you need something only the human can do (an account, key, payment or
  licence), open an issue labelled `needs-human` that says exactly what to do.
  Then stop, or continue with work that does not depend on it.
- If a noticeable choice is a matter of taste, and neither the spec nor the
  decisions answer it, do not stop. Make a temporary choice that is easy to
  change, and open an issue labelled `needs-taste` with 2 or 3 different
  options, with screenshots where possible.
- Never fake a missing service, key or result to make something appear to work.

## Never
- Push to `main`, or merge a pull request.
- Weaken, skip or delete a test to make a check pass.
- Change `scripts/verify`, `.github/` or this file, unless the issue asks for it.
- Commit passwords, keys or other secrets.
