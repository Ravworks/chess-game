# Spec

**Status:** Approved
<!-- Draft or Approved. The director sets Approved in the pull request with the
     spec, and the human approves by merging it. Workers do not start before. -->

## Goal
A calm, polished chess game for one player that runs in a desktop browser and
follows the official rules. The player faces bots whose logic is easy to explain
and visible on screen. The project is also a practical example for testing and
learning how to build software with AI agents, so simple and understandable
wins over clever.

## Who it is for
One player, on a desktop computer with a mouse and keyboard, who knows how the
chess pieces move. The game does not teach the rules.

## In scope
<!-- What the first version must do. Keep it small. -->
- The official rules (the FIDE Laws of Chess)
- Three bots: **Random** plays any legal move, **Greedy** takes the most valuable
  piece it can, and **Thinker** looks a few moves ahead and picks the best outcome
- A panel, which can be switched off, that shows the bot's move beside other
  options, each with the score from the bot's own logic
- Each side played by the player or a bot, including bot against bot
- Highlighted legal moves, a move list, undo and restart
- Arrows the player can draw on the board to plan ahead
- A replay of the last game
- Sound and animation

## Out of scope
<!-- What a reader might expect but we are deliberately not doing now.
     Workers must not build these, even when it seems easy. -->
- Accounts, adverts and online play
- Two people playing each other on one computer. Until the bots arrive, the
  player moves both sides, but only to try the board and the rules.
- A clock
- Saved games
- Lessons

## Acceptance criteria
<!-- The project is done when all of these are true. Each one must describe
     something you can observe. Never reuse a number, because issues refer to
     them.
     Checked by: "verify" (an automated check) or "human" (needs judgement). -->

### M1: Board

| # | Criterion | Checked by |
| :- | :- | :- |
| AC-1 | The page shows a board of 8 by 8 squares with White at the bottom, a light square in the bottom right corner, and the letters a to h and numbers 1 to 8 along the edges. | verify |
| AC-2 | When the page opens, all 32 pieces are in their official starting places. | verify |
| AC-3 | Dragging a piece to any other square moves it there, whatever its type or colour and whoever moved last. | verify |
| AC-4 | Clicking a piece selects it and marks it visibly. Clicking another square then moves it there, and clicking the same piece again cancels the selection. After any move or drag, nothing is selected. | verify |
| AC-5 | A piece that moves to an occupied square replaces the piece there, whatever its type or colour. | verify |
| AC-6 | Dropping a piece outside the board or on its own square, or clicking an empty square with nothing selected, changes no piece. | verify |
| AC-7 | The whole board is visible without scrolling when the page area inside the browser window is 1280 by 600 or 1920 by 950 pixels. | verify |
| AC-8 | The board looks calm, the pieces are easy to tell apart, and moving them feels pleasant. | human |

## Milestones
<!-- The steps towards the end product, in order. Each one ends with something
     the human can try and judge. One milestone is fine for a small project.
     Every acceptance criterion belongs to exactly one milestone. -->
Only the current milestone has detailed criteria and interfaces. Those of a later
milestone are added when it is planned. Workers build only the current one.

| # | The human can try | Criteria |
| :- | :- | :- |
| M1 **Board** (current) | A chessboard with all pieces in their starting places, where any piece can be moved to any square. There are no turns or rules yet. | AC-1 to AC-8 |
| M2 **Rules** | All the official rules, with turns, highlighted legal moves, check, checkmate and draws. The player moves both sides to test them, with simple sounds and animation. | Later |
| M3 **Bots** | Games against Random, Greedy or Thinker, with the scored options behind each bot move. | Later |
| M4 **Game setup** | Choosing a colour or bot against bot, with a move list, undo and restart. | Later |
| M5 **Planning and replay** | Drawing arrows to plan ahead, and scrolling through the last game. | Later |
| M6 **Polish** | The finished feel, with a refined look, sound and animation. | Later |

## Interfaces
<!-- Data formats, function signatures or APIs that separate parts must agree
     on. Settle these before giving parts to different workers. -->

### M1: Board

- `src/rules` holds the position and changes it. It runs without a browser.
- `src/ui` draws the position and passes on what the player does. It changes the
  position only through `src/rules`, and uses nothing else from it.
- `src/settings.ts` holds the values that change the look and feel, such as
  colours and sizes, each with a comment.

```ts
// src/rules
type Color = 'white' | 'black'
type PieceType = 'king' | 'queen' | 'rook' | 'bishop' | 'knight' | 'pawn'
type Piece = { color: Color; type: PieceType }
type Square = string                       // 'a1' to 'h8'
type Position = ReadonlyMap<Square, Piece> // empty squares are left out

startPosition(): Position

// Never changes the position it is given. Returns a new position with the piece
// moved, replacing any piece on `to`. If `from` is empty or equal to `to`, it
// returns the same object. Throws if a square is not 'a1' to 'h8'.
// M2 replaces this function with one that follows the rules of chess.
movePiece(position: Position, from: Square, to: Square): Position
```

On the page, each square is an element with `data-square="e4"`, and with
`data-piece="white-knight"` when a piece is on it. The selected square also has
`data-selected="true"`. The checks use these to find squares and pieces.

## Constraints
<!-- Fixed technology, budget, performance, privacy or licence limits. -->
- **Technology:** TypeScript, built with Vite, and drawn with ordinary HTML, CSS
  and SVG, without a user interface framework. ESLint, Vitest and Playwright do
  the checks. `docs/decisions.md` explains the main choices.
- It runs on the player's own computer with Node.js 22.13 or newer. After
  installing, it needs no internet connection and no paid service.
- It works in current desktop versions of Chrome, Edge and Firefox. `verify`
  tests it in Chromium, the open-source base of Chrome and Edge.
- Exact versions are fixed in `package-lock.json`.
- Pieces, sounds and fonts are made for this project or have a licence that
  allows free reuse. `README.md` lists the source and licence of each.
- No personal data is collected.
- `docs/profile.md` asks `verify` to let a bot play complete games. That check
  starts in M3, when there are bots.

## Open questions
<!-- Unanswered questions for the human. Must be empty before approval. -->
