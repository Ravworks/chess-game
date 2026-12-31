# Chess Game

A calm chess game for one player in a desktop browser. When finished, it follows
the official rules, and you play against bots whose logic is easy to explain:

- **Random** plays any legal move.
- **Greedy** takes the most valuable piece it can.
- **Thinker** looks a few moves ahead and picks the best outcome.

After each bot move, the game will show how the bot scored that move and some of
the others it considered. You will also be able to let two bots play each other.

The project is also a practical example of building software with AI agents,
directed by a human.

## Status
Nothing can be played yet. The page opens, but it is still empty: the board comes
next. `docs/spec.md` describes what will be built, and in which steps.

## Start the game
You need [Node.js](https://nodejs.org) 22.13 or newer. In a terminal, in the
folder of this project:

1. Install once, and again after every update: `npm ci`
2. Start: `npm start`

The game opens in your browser. If it does not, open the address shown in the
terminal. Press Ctrl+C in the terminal to stop it.

## Check that it works
These need Bash, which Linux and macOS have. On Windows, use Git Bash.

- `scripts/setup` installs everything, including a browser for the tests.
- `scripts/verify` runs every check, and saves screenshots in `artifacts/`.

## Where things are
- `docs/spec.md`: what we are building
- `docs/vision.md`: how it should feel
- `docs/decisions.md`: what has been decided, and why
- `docs/profile.md`: how this type of project is built and checked
- `docs/director.md`: how the work is planned and assigned
- `AGENTS.md`: the rules every agent follows
- `src/`: the game, with its rules in `src/rules`. Tests that need no browser sit
  next to the code, as `*.test.ts`.
- `tests/`: tests of the real page in a browser, as `*.spec.ts`
- `scripts/`: installing the project and checking that it works
