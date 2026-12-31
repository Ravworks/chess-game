# Chess Game

A calm chess game for one player in a desktop browser. It follows the official
rules, and you play against bots whose logic is easy to explain:

- **Random** plays any legal move.
- **Greedy** wins the most material it can right now.
- **Thinker** looks a few moves ahead and picks the best outcome.

After each bot move, the game shows how the bot scored that move and some of the
others it considered. You can also let two bots play each other.

The project is also a practical example of building software with AI agents,
directed by a human.

## Status
Nothing can be played yet. `docs/spec.md` describes what will be built, and in
which steps. The instructions for installing and starting the game will be added
here with the first playable version.

## Where things are
- `docs/spec.md`: what we are building
- `docs/vision.md`: how it should feel
- `docs/decisions.md`: what has been decided, and why
- `docs/profile.md`: how this type of project is built and checked
- `docs/director.md`: how the work is planned and assigned
- `AGENTS.md`: the rules every agent follows
- `scripts/`: installing the project and checking that it works
