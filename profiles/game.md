# Profile: game

For games and other projects where the experience matters as much as whether it
works. Automated checks show that a build is worth playing. Only the human can
say whether it is good.

## Ask in the interview
- What should it feel like to play? Which games come close, and what do you like
  about them?
- What should it not be?
- Who plays it, on what device, and how long is one session?
- What makes a player want another round?

## Extra file: `docs/vision.md`
Create it together with the spec, in at most one page:
- **Feeling:** one or two sentences
- **Pillars:** 3 to 5 principles that settle disagreements, such as "calm over
  exciting"
- **Examples:** games or images, and what to take from each
- **Not this:** what to avoid

Every worker reads it before making anything the player sees, hears or feels.

## Milestones
Many small ones, each playable. Get the core of the game right before adding
content, menus or polish. Expect to throw early versions away.

## Build rules
- **Rules without graphics.** The game's rules and state live in their own part,
  which runs without a screen. The screen shows that state and sends the
  player's input. It never decides what is allowed.
- **Repeatable.** The same starting point, input and random seed give the same
  result, so that a bug can be replayed.
- **Bots play fair.** They use the same input as a player.
- **One place for tuning.** Values that change the feel, such as speeds, delays,
  colours and difficulty, are in one settings file with a comment for each.

## What `scripts/verify` checks
1. Code style and obvious mistakes
2. Tests for the rules, especially the exceptions
3. A bot plays many complete games without the screen: no crashes, no illegal
   states, and every game ends
4. The real game starts, and a scripted player makes a few moves on screen
5. Screenshots of the main moments in `artifacts/`

## What the reviewer adds
- Compare the screenshots with `docs/vision.md`: is it readable, is it
  consistent, does it fit the pillars?
- Try what a playful or impatient person would do, such as clicking quickly or
  in the wrong order.
- Do not judge whether it is fun. Put doubts about that under "Unsure about".

## Playing a milestone
Give the human one or two things to pay attention to, not a long checklist. Ask
what they felt first, and for solutions second. "It feels slow" is useful, even
without an idea of how to fix it.
