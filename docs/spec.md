# Spec

**Status:** Draft
<!-- Draft or Approved. The director sets Approved in the pull request with the
     spec, and the human approves by merging it. Workers do not start before. -->

## Goal
A calm, polished chess game for one player that runs in a desktop browser and
follows the official rules. The player faces bots whose logic is easy to explain
and visible on screen. The project is also a practical example for testing and
learning how to build software with AI agents, so simple and understandable
wins over clever.

## Who it is for
Martijn, on a desktop computer with a mouse and keyboard. The player knows how
the chess pieces move. The game does not teach the rules.

## In scope

### Rules
- Every move of the official rules (the FIDE Laws of Chess), including castling,
  en passant and promotion to a queen, rook, bishop or knight.
- The game ends by itself on checkmate, stalemate, too few pieces to give
  checkmate, the same position five times, or 75 moves by each side without a
  capture or pawn move.
- After the same position three times, or 50 such moves by each side, the
  official rules let a player *claim* a draw. A **Claim draw** button appears on
  the player's turn when this applies. Bots never claim.

### Bots
Each bot scores every legal move with one idea, and plays the move with the best
score. If several moves share the best score, it picks one of them at random.
Piece values: pawn 1, knight 3, bishop 3, rook 5, queen 9.

| Bot | Idea | Score it gives a move |
| :- | :- | :- |
| **Random** | Plays any legal move. | The chance of being picked, equal for every move |
| **Greedy** | Wins the most material it can right now. | The value of the captured piece. Promoting adds the value gained, so 8 for a queen |
| **Thinker** | Looks a few moves ahead and assumes both sides play their best. | Its material minus the opponent's at the end of the best line. Giving checkmate beats any material, being checkmated is worse than any, and a draw counts as 0 |

Thinker looks 3 single moves ahead: its own, the reply, and its own again. This
number is a setting.

### Bot evaluation
After each bot move, a panel shows the move it played next to up to four other
moves it considered, the best-scoring ones first. Each has the score from the
table above, seen from that bot's side. For Random these are other legal moves
with the same chance. If the bot chose between equally good moves, the panel
says how many there were. The player can switch the panel off and on.

### Playing
- **Player setup:** White and Black can each be the player or any of the three
  bots, with at most one player. This is also how the player picks a colour, and
  how two bots play each other.
- The player's side is at the bottom of the board. When two bots play, White is.
- The player moves by dragging a piece, or by clicking it and then a square. The
  legal moves of the selected piece are highlighted.
- The last move and a king in check are marked.
- **Move list** in standard chess notation, such as `Nf3`.
- **Undo** takes back the player's last move and the bot's answer to it.
- **Restart** begins again with the same setup. **New game** returns to setup.
- When two bots play, the player can pause and continue, to study a move.
- **Arrows:** dragging with the right mouse button draws an arrow between two
  squares, and drawing the same arrow again removes it. One action clears all
  arrows. They stay until removed or until a new game starts, and never affect
  the game.
- **Replay:** after a game ends, the player can step back and forth through it,
  jump to the start or end, or click a move in the list. It stays available
  until the next game starts or the page is closed.

### Feel
- Pieces slide to their square.
- A move, a capture, a check and a checkmate each have their own sound and
  visual response. Sound can be switched off.

## Out of scope
- Playing against another person, on one computer or online
- Accounts, adverts, and putting the game online
- A clock, resigning and offering a draw
- Saved games, a library of past games, and importing or exporting games
- Lessons, hints, or an evaluation of the player's own moves
- Showing past bot evaluations during a replay
- Strong bots, opening books, chess engines such as Stockfish, or AI models
- Phones, tablets and touch input

## Acceptance criteria
<!-- The project is done when all of these are true. Each one must describe
     something you can observe. Never reuse a number, because issues refer to
     them.
     Checked by: "verify" (an automated check) or "human" (needs judgement). -->

| # | Criterion | Checked by |
| :- | :- | :- |
| AC-1 | The number of legal move sequences matches the published counts for the starting position and for at least three positions full of castling, en passant and promotion. | verify |
| AC-2 | Each automatic ending listed under Rules ends the game, and the screen shows the result and the reason. | verify |
| AC-3 | "Claim draw" appears on the player's turn after three repetitions or 50 moves without a capture or pawn move, ends the game as a draw when used, and is absent otherwise. | verify |
| AC-4 | The player can play by dragging and by clicking, sees the legal moves of the selected piece, and cannot make an illegal move. | verify |
| AC-5 | When a pawn reaches the last rank, the player chooses one of the four pieces before the bot answers. | verify |
| AC-6 | The last move and a king in check are marked on the board. | verify |
| AC-7 | Random plays 200 complete games against itself without a screen: no crashes, only legal moves, and every game ends. | verify |
| AC-8 | The player can choose Random, Greedy or Thinker as the opponent. | verify |
| AC-9 | In prepared positions, Greedy and Thinker give every legal move the score described under Bots, and play one with the best score. | verify |
| AC-10 | Every pairing of the three bots completes games without a screen, with no crashes and only legal moves. | verify |
| AC-11 | After a bot move, the panel shows the played move and up to four others with exactly the scores the bot used, and the number of equally good moves. It can be switched off and on. | verify |
| AC-12 | In a prepared middlegame position on GitHub's test machine, Thinker chooses within 3 seconds, and the page keeps responding while it thinks. | verify |
| AC-13 | The human can follow why each bot played its moves, using the panel. | human |
| AC-14 | White and Black can each be set to the player or any bot, but not both to the player. The player's side is at the bottom. | verify |
| AC-15 | Two bots play a full game on screen without input, and the player can pause and continue it. | verify |
| AC-16 | The move list shows every move of the game in standard notation. | verify |
| AC-17 | Undo returns to the position before the player's last move, also after the game has ended and while a bot is thinking. | verify |
| AC-18 | Restart begins a new game with the same setup, and New game returns to setup, also while a bot is thinking. | verify |
| AC-19 | The player can draw, remove and clear arrows during a game, and doing so changes neither the position nor whose turn it is. | verify |
| AC-20 | After a game ends, the player can step through every position in both directions, jump to the start or end, and open a position from the move list. | verify |
| AC-21 | A move, a capture, a check and a checkmate each trigger their own sound and visual response, and no sound plays when sound is off. | verify |
| AC-22 | The human finishes a game against each bot without noticing a rule error. | human |
| AC-23 | The human finds that the game feels calm, polished and satisfying. | human |

## Milestones
<!-- The steps towards the end product, in order. Each one ends with something
     the human can try and judge. One milestone is fine for a small project.
     Every acceptance criterion belongs to exactly one milestone. -->

**Provisional:** the milestones are still being discussed.

| # | The human can try | Criteria |
| :- | :- | :- |
| M1 | A game as White against Random, with the full official rules | AC-1 to AC-7 |
| M2 | Games against Greedy and Thinker, with the scores behind each bot move | AC-8 to AC-13 |
| M3 | Any setup, including bot against bot, with the move list, undo and restart | AC-14 to AC-18 |
| M4 | Planning with arrows, and replaying the last game | AC-19, AC-20 |
| M5 | The finished feel: sound, animation and polish | AC-21 to AC-23 |

## Interfaces
<!-- Data formats, function signatures or APIs that separate parts must agree
     on. Settle these before giving parts to different workers. -->

The code has five parts. Each may use only the parts to its left; any part may
read the settings:

`src/rules` ← `src/bots` ← `src/game` ← `src/ui`, and `src/settings.ts`

- **rules** knows chess and nothing else. Only this part uses `chess.js`.
- **bots** turns a position into scored moves.
- **game** runs a game: whose turn it is, undo, pause, restart and replay.
- **ui** draws the state and passes on input. It never decides what is legal.
- **settings** holds every value that changes the feel or difficulty, each with
  a comment.

`rules`, `bots` and `game` run without a browser.

```ts
// src/rules
type Color = 'white' | 'black'
type PieceType = 'pawn' | 'knight' | 'bishop' | 'rook' | 'queen' | 'king'
type Promotion = 'knight' | 'bishop' | 'rook' | 'queen'
type Move = { from: string; to: string; promotion?: Promotion } // squares: 'e4'

type PlayedMove = {
  move: Move
  san: string             // standard notation, such as 'Nf3'
  captured?: PieceType    // 'pawn' for en passant
  fenAfter: string        // the position after the move
}

type DrawReason = 'stalemate' | 'insufficient-material' | 'fivefold-repetition'
  | 'seventy-five-moves' | 'claimed-repetition' | 'claimed-fifty-moves'
type Result =
  | { winner: Color; reason: 'checkmate' }
  | { winner: null; reason: DrawReason }

// Plain data that is never changed in place. Every function returns a new state.
type GameState = {
  startFen: string        // FEN is the standard text format for a position
  fen: string
  turn: Color
  inCheck: boolean
  history: PlayedMove[]
  drawClaim: 'claimed-repetition' | 'claimed-fifty-moves' | null
  result: Result | null
}

newGame(startFen?: string): GameState
legalMoves(state: GameState): Move[]           // empty when the game has ended
play(state: GameState, move: Move): GameState  // throws if the move is illegal
claimDraw(state: GameState): GameState         // throws if there is no claim
takeBack(state: GameState, moves: number): GameState

// src/bots
type BotId = 'random' | 'greedy' | 'thinker'
type Score =                                   // from the bot's own side
  | { kind: 'chance'; oneIn: number }          // Random
  | { kind: 'material'; points: number }       // Greedy and Thinker
  | { kind: 'checkmate'; by: 'bot' | 'opponent' } // Thinker
type ScoredMove = { move: Move; san: string; score: Score }
type Decision = {
  chosen: ScoredMove
  others: ScoredMove[]    // every other legal move, best first
  equalBest: number       // moves sharing the best score, including the chosen
}
type Bot = {
  id: BotId
  name: string
  idea: string            // the one-sentence explanation
  decide(state: GameState, random: () => number): Decision
}

// src/game
type Player = 'human' | BotId
type Setup = { white: Player; black: Player; seed: number }
```

A bot only returns a move. The game plays it through the same `play` function as
the player's moves. The random numbers for a bot move come from the seed and the
number of moves already played, so the same seed and moves always give the same
game, also after an undo.

## Constraints
- **Technology:** TypeScript, built with Vite, drawn with ordinary HTML, CSS and
  SVG, without a user interface framework. `chess.js` for the rules. ESLint,
  Vitest and Playwright for the checks. See `docs/decisions.md`.
- Runs locally on Node.js 22 or newer. After installing, it needs no internet
  connection, no server of our own and no paid service.
- Works in current desktop versions of Chrome, Edge and Firefox. `verify` tests
  in Chromium, the open-source base of Chrome and Edge.
- Exact versions are fixed in `package-lock.json`.
- Thinker runs in a Web Worker, a background thread, so the board never freezes.
- Pieces, sounds and fonts must be made for this project or have a licence that
  allows free reuse. List the source and licence of each in `README.md`.
- No personal data is collected, and nothing is stored after the page closes.

## Open questions
<!-- Unanswered questions for the human. Must be empty before approval. -->
