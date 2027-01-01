# Chess Game

A calm chess game for one player in a desktop browser. It follows the official rules,
and you play against bots whose logic is easy to explain:

- **Random** plays any legal move.
- **Greedy** takes the most valuable piece it can.
- **Thinker** looks a few moves ahead and picks the best outcome.

After each bot move, the game shows how the bot scored that move and up to four other
options. Later, you will also be able to let two bots play each other.

The project is also a practical example of building software with AI agents,
directed by a human.

## Status
You play White against a bot, by the official rules. Choose Random, Greedy or
Thinker beside the board, also halfway through a game: the new bot then plays on.

Move by dragging a piece, or by clicking it and then a square. The board marks where the piece may go, what the last
move was, and a king in check. A pawn that reaches the far side lets you choose a
queen, rook, bishop or knight.

Beside the board you see whose turn it is and how the game ended: by checkmate, or as
a draw. When the rules allow you to claim a draw, a button for it appears. Other
buttons start a new game, turn the sounds off and on, and hide or show the scores.

The scores are below the buttons. The move the bot played is on top, and the best other
options follow. Random shows the chance of each move, and Greedy the points it wins at
once. Thinker shows how many points its pieces are ahead of yours after its move, your
reply and its next move, or a checkmate it sees coming. Above them you see how many
moves were equally good: the bot picks one of those at random.

`docs/spec.md` describes what will be built, and in which steps.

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
- `src/`: the game, with its rules in `src/rules` and what you see in `src/ui`.
  Tests that need no browser sit next to the code, as `*.test.ts`.
- `src/settings.ts`: the colours, sizes and volume, to change how the game looks and
  sounds
- `tests/`: tests of the real page in a browser, as `*.spec.ts`
- `scripts/`: installing the project and checking that it works

## Sounds
All six sounds were made for this project: `pick-up.wav`, `put-back.wav`, `move.wav`,
`capture.wav`, `check.wav` and `game-end.wav`, in `src/ui/sounds`. The script
`make-sounds.mjs` in that folder calculates them, without recordings or work of others.
You may use them freely, without conditions, under
[CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/).

## Pieces
The pictures in `src/ui/pieces` are the
[standard chess pieces of Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces/Standard),
drawn by Colin M.L. Burnett (Cburnett). They come from there by way of the library
[python-chess](https://pypi.org/project/chess/) 2.1.0. For this game, their fixed
colours were replaced by the ones in `src/settings.ts`.

The author offers them under several licences. This project uses the BSD 3-Clause
licence, which allows free reuse as long as the copyright notice and the licence
stay with them. Both are in `src/ui/pieces/LICENSE.txt`.
