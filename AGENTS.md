# Working in this repository

Every agent reads this file at the start of a session. Keep it short: a rule
belongs here only if breaking it has caused a problem, or would be costly.

## Before you start
1. Create your branch from the latest milestone branch you were given, and read
   everything below there, not on `main`.
2. Read `docs/spec.md` (what we are building), `docs/profile.md` (how this type
   of project is built and checked) and `docs/decisions.md` (what is already
   settled, and why).
3. Read the issue you were given. If its goal or acceptance criteria are
   missing or contradict the spec, ask in the issue and stop.
4. If the spec on `main` still says Draft, only work on the spec itself.

## Commands
- `scripts/setup` installs everything from a clean machine.
- `scripts/verify` is the only definition of "works". Run it before every push.

## How work moves
- Each milestone has one branch, such as `milestone/2`, and one pull request
  from it to `main`. The human judges the milestone and merges that one.
- One issue, one branch, started from the milestone branch and not from `main`.
  Do not open a pull request for a single issue.
- Stay inside the issue. If you find other problems, open a new issue.
- Commit and push often. Your workspace can disappear; GitHub does not.

When your issue is done:
1. Have the `reviewer` agent check your branch. Tell it to compare with the
   milestone branch instead of `main`. Fix what it finds.
2. Merge the latest milestone branch into yours and run `scripts/verify` again.
   If it passes, push the result to the milestone branch. Never force-push.
   If the push is refused, repeat this step. If merging needed more than trivial
   changes, have the reviewer check again.
3. Wait for the `verify` check on the milestone's pull request. If your work
   broke it, fix that before anything else. If a newer push cancelled your check,
   wait for the newest one.
4. Comment on the issue: what changed, the `scripts/verify` summary, and the
   reviewer's final verdict, unedited. Start the comment with "Finished in
   milestone/N". The issue closes when the milestone is merged.

## Roles
- **Director**: talks to the human, maintains the spec and decisions, writes
  issues, assigns work. Does not write product code. See `docs/director.md`.
- **Worker**: completes one issue. Does not talk to other workers.
- **Reviewer**: checks work it did not write. Does not fix it.
- **Human**: decides, judges each milestone, and merges it into `main`.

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
- Push to `main`, or merge anything into it.
- Weaken, skip or delete a test to make a check pass.
- Change `scripts/verify`, `.github/` or this file, unless the issue asks for it.
- Commit passwords, keys or other secrets.
