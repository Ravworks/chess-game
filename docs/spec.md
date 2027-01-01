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
- Highlighted legal moves, the last move marked, a move list, undo and a new game
- Arrows the player can draw on the board to plan ahead
- A replay of the last game
- Sound

## Out of scope
<!-- What a reader might expect but we are deliberately not doing now.
     Workers must not build these, even when it seems easy. -->
- Accounts, adverts and online play
- Two people playing each other on one computer. Until the bots arrive, the
  player moves both sides, but only to try the board and the rules.
- A clock
- Saved games
- Lessons
- Pieces that slide from square to square. The last move is highlighted instead.

## Acceptance criteria
<!-- The project is done when all of these are true. Each one must describe
     something you can observe. Never reuse a number, because issues refer to
     them.
     Checked by: "verify" (an automated check) or "human" (needs judgement). -->

### M1: Board

M1 came before the rules. AC-3, AC-4 and AC-5 held until M2, whose rules replace
them. The others stay true.

| # | Criterion | Checked by |
| :- | :- | :- |
| AC-1 | The page shows a board of 8 by 8 squares with White at the bottom, a light square in the bottom right corner, and the letters a to h and numbers 1 to 8 along the edges. | verify |
| AC-2 | When the page opens, all 32 pieces are in their official starting places. | verify |
| AC-3 | *Replaced by AC-9 and AC-10.* Dragging a piece to any other square moves it there, whatever its type or colour and whoever moved last. | verify |
| AC-4 | *Replaced by AC-10.* Clicking a piece selects it and marks it visibly. Clicking another square then moves it there, and clicking the same piece again cancels the selection. After any move or drag, nothing is selected. | verify |
| AC-5 | *Replaced by AC-9.* A piece that moves to an occupied square replaces the piece there, whatever its type or colour. | verify |
| AC-6 | Dropping a piece outside the board or on its own square, or clicking an empty square with nothing selected, changes no piece. | verify |
| AC-7 | The whole board is visible without scrolling when the page area inside the browser window is 1280 by 600 or 1920 by 950 pixels. | verify |
| AC-8 | The board looks calm, the pieces are easy to tell apart, and moving them feels pleasant. | human |

### M2: Rules

Since M3, a bot can have the move. AC-10, AC-12, AC-13 and AC-16 are about the
player's own turn. AC-24 says what the player can do during the turn of a bot.

| # | Criterion | Checked by |
| :- | :- | :- |
| AC-9 | White moves first and the turns alternate. Only moves that the official rules allow are possible, by dragging or clicking, including castling (by moving the king two squares) and en passant. Anything else changes no piece. | verify |
| AC-10 | Clicking a piece of the side to move selects it and marks it visibly. Clicking one of its legal squares moves it there, and clicking another piece of the same side selects that one instead. Clicking the same piece again, or any other square, cancels the selection. After any move or drag, nothing is selected. | verify |
| AC-11 | A pawn that reaches the far side lets the player choose a queen, rook, bishop or knight. Cancelling the choice puts the pawn back, and it is still the same side's turn. | verify |
| AC-12 | While a piece is selected or dragged, every square it may go to is marked, with captures marked differently, including en passant. No other square has such a mark. | verify |
| AC-13 | After a move, the square the piece came from and the one it went to are both highlighted, until the next move or a new game. The piece is on its new square at once, without sliding, and the next move is possible immediately. | verify |
| AC-14 | A king in check is clearly marked. Checkmate ends the game and shows who won. | verify |
| AC-15 | The game ends as a draw by itself, and shows why, on stalemate, when too few pieces are left to win, when the same position occurs for the fifth time, and after 75 moves by each side without a capture or pawn move. | verify |
| AC-16 | When the position on the board has occurred at least three times, or after 50 moves by each side without a capture or pawn move, a button lets the player claim a draw. It ends the game and shows why. At other times a draw cannot be claimed. | verify |
| AC-17 | A "New game" button puts the official starting position back at any time, with White to move and nothing selected, marked or claimable. After a game has ended, no piece can be moved until it is pressed. | verify |
| AC-18 | The page shows whose turn it is. This text, the result and the buttons are beside the board, never over it, and are visible together with the whole board without scrolling at the two sizes of AC-7. | verify |
| AC-19 | These each have their own short sound: picking up or selecting a piece, putting it back without moving, a move, a capture, a check, and the end of the game. One move plays one sound, the most important: game end, then check, then capture, then move. | verify |
| AC-20 | A button turns all sound off and on again, and shows which it is. Sound is on when the page opens. | verify |
| AC-21 | Playing a game feels calm and satisfying, the marks are clear without being busy, and the sounds are pleasant. | human |

### M3: Bots

| # | Criterion | Checked by |
| :- | :- | :- |
| AC-22 | The player has White and the chosen bot has Black. The bot answers each move of the player with one legal move, until the game ends. | verify |
| AC-23 | Beside the board, the player can choose Random, Greedy or Thinker, and see which one is playing. Random is chosen when the page opens. Choosing another bot continues the game, and the new bot plays from the next bot move on. "New game" keeps the chosen bot. | verify |
| AC-24 | During the turn of a bot, the player cannot select or move a piece or claim a draw. "New game" still works, and a move the bot was about to make never appears in the new game. | verify |
| AC-25 | A bot moves after a short, fixed pause, with the same highlights and sounds as the player. Choosing a move does not noticeably hold up the page: at most a quarter of a second in each of a few fixed busy positions, one of them with several queens on each side. | verify |
| AC-26 | Random can play every legal move, each with the same chance. | verify |
| AC-27 | Greedy plays a move that wins the most points at once, by a capture, including en passant, a promotion, or both. | verify |
| AC-28 | Thinker plays a move with the best score three single moves ahead, as D-9 and D-15 describe. If it can give checkmate at once, it does. | verify |
| AC-29 | After each bot move, a panel shows that move and up to four others, the best first, each with the score the bot used, and how many moves were equally good. A button hides and shows the panel. It is shown when the page opens. It is never over the board, and everything beside the board is visible together with the whole board without scrolling at the two sizes of AC-7. | verify |
| AC-30 | Every bot plays complete games with either colour against every bot, itself included, without the screen. All moves are legal and every game ends. The same random seed gives the same game. | verify |
| AC-31 | The moves of each bot make sense from its scores, the bots feel different from each other, and the pace is calm. | human |
| AC-32 | In a window of any size from 340 by 300 pixels, and at any browser zoom that leaves that much room, the whole board can be seen at once, nothing covers anything else, and everything can be reached. In a narrow window the panel is below the board, and in a small one the page may scroll down, never sideways. In a window larger than 1252 by 950, the board and the panel grow together. Changing the size or the zoom gives the same page as opening it that way. | verify |

## Milestones
<!-- The steps towards the end product, in order. Each one ends with something
     the human can try and judge. One milestone is fine for a small project.
     Every acceptance criterion belongs to exactly one milestone. -->
Only the current milestone has detailed criteria and interfaces. Those of a later
milestone are added when it is planned. Workers build only the current one.

| # | The human can try | Criteria |
| :- | :- | :- |
| M1 **Board** (done) | A chessboard with all pieces in their starting places, where any piece can be moved to any square. There are no turns or rules yet. | AC-1 to AC-8 |
| M2 **Rules** (done) | All the official rules, with turns, highlighted legal and last moves, promotion, check, checkmate, draws, simple sounds and a button for a new game. The player moves both sides to test them. | AC-9 to AC-21 |
| M3 **Bots** (current) | Games against Random, Greedy or Thinker, with the scored options behind each bot move. The player has White. | AC-22 to AC-32 |
| M4 **Game setup** | Choosing a colour or bot against bot, with a move list and undo. | Later |
| M5 **Planning and replay** | Drawing arrows to plan ahead, and scrolling through the last game. | Later |
| M6 **Polish** | The finished feel, with a refined look and sound. | Later |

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
// Replaced in M2, together with startPosition.
movePiece(position: Position, from: Square, to: Square): Position
```

On the page, each square is an element with `data-square="e4"`, and with
`data-piece="white-knight"` when a piece is on it. The selected square also has
`data-selected="true"`. The checks use these to find squares and pieces.

### M2: Rules

The division between `src/rules`, `src/ui` and `src/settings.ts` stays as in M1.
chess.js is used only inside `src/rules`, and none of its types or values leave it.

**The rules.** A game state is one moment in a game. It never changes: each
function returns a new one. An older state therefore stays usable, which undo needs
in M4. `Color`, `PieceType`, `Piece`, `Square` and `Position` stay as they are.
`startPosition` and `movePiece` go away once the page uses these instead:

```ts
// src/rules
type PromotionType = 'queen' | 'rook' | 'bishop' | 'knight'
type Move = { from: Square; to: Square; promotion?: PromotionType }

// A move that is allowed, or was played. Castling is the move of the king. A
// promotion is four legal moves, one for each piece.
type LegalMove = Move & { isCapture: boolean } // also true for en passant

type DrawClaim = 'threefold-repetition' | 'fifty-moves'
type Result =
  | { winner: Color; reason: 'checkmate' }
  | {
      winner: null
      reason:
        | 'stalemate'
        | 'insufficient-material'
        | 'fivefold-repetition'
        | 'seventy-five-moves'
        | DrawClaim // ended by claimDraw
    }

type GameState = {
  readonly position: Position
  readonly turn: Color
  readonly legalMoves: readonly LegalMove[] // empty once the game has ended
  readonly isCheck: boolean                 // also true at checkmate
  readonly result: Result | null            // null while the game goes on
  readonly drawClaim: DrawClaim | null      // null if none, or once the game has ended
  readonly lastMove: LegalMove | null       // null before the first move
}

// Starts from the official starting position, or from a position in FEN, the
// usual way to write one as text. Throws if the FEN is not valid.
startGame(fen?: string): GameState

// Throws if the move is not one of `legalMoves`, for example because the
// promotion is missing. The screen only offers legal moves.
playMove(state: GameState, move: Move): GameState

// Throws if `drawClaim` is null.
claimDraw(state: GameState): GameState
```

If several reasons apply at once, the first in this order counts: checkmate,
stalemate, insufficient material, five repetitions, 75 moves. For claims, three
repetitions come before 50 moves. The position a game starts from counts as its
first occurrence. The state may hold more, such as how often each position occurred,
but nothing outside `src/rules` uses that.

A state lists all its legal moves with their details, which suits the page but is
slow to do many thousands of times. Thinker's search in M3 therefore needs its own
faster function in `src/rules`, beside these (see D-5).

**The current game.** `src/ui/game.ts` holds the one game on the page. The board,
the panel and the sounds all use it, and do not know about each other.

```ts
// src/ui/game.ts
// What just happened. Each action gives one event, the most important that fits:
// game-end, then check, then capture, then move.
type GameEvent =
  | 'pick-up' | 'put-back'
  | 'move' | 'capture' | 'check' | 'game-end'
  | 'new-game' // has no sound

type CurrentGame = {
  readonly state: GameState
  readonly selected: Square | null // the piece that is selected or being dragged
  // Does nothing if the piece is already selected, if the square has no piece of the
  // side to move, or if the game has ended.
  pickUp(square: Square): void
  putBack(): void                  // no event if nothing is selected
  // These three also clear the selection, without a 'put-back'.
  play(move: Move): void
  claimDraw(): void                // 'game-end'
  startAgain(): void               // from the official starting position
  // Calls the listener after each event, when `state` and `selected` are up to date.
  onEvent(listener: (event: GameEvent) => void): void
}

createGame(start: GameState): CurrentGame
```

Selecting another piece of the same side is one `pick-up`. Dropping a piece where it
may not go, and cancelling a promotion, are each a `put-back`.

**Choosing a promotion.** `src/ui/promotion.ts` asks the player, and the caller plays
the move. While the choice is open, the rest of the page does not respond, and the
pawn stays on its old square, still selected.

```ts
// src/ui/promotion.ts
// `square` is where the pawn arrives. Gives null when the player cancels, by
// pressing Escape or clicking anywhere else.
choosePromotion(color: Color, square: Square): Promise<PromotionType | null>
```

**What the page tests use.** `data-square`, `data-piece` and `data-selected` stay as
in M1, and `data-selected` also marks the square of a piece being dragged. New are:

- `data-legal="move"` or `data-legal="capture"` on each square the selected piece may
  go to
- `data-last-move="from"` and `data-last-move="to"` on the squares of the last move.
  For castling, these are the squares of the king.
- `data-check="true"` on the square of a king in check
- An element with the role `status` that holds the turn and the result as text
- Buttons, found by their names: "New game", "Claim draw", "Sound", and "Queen",
  "Rook", "Bishop" and "Knight" in the promotion choice. "Claim draw" is only on the
  page when a draw can be claimed. "Sound" has `aria-pressed`, which is `true` when
  sound is on.
- `/?position=<FEN>`, encoded as a part of a web address, opens the page with that
  position. It is for tests only: nothing on the page mentions it, and "New game"
  always gives the official starting position. A FEN that is not valid is an error.

### M3: Bots

`src/bots` holds the bots. It runs without a browser, and uses `src/rules` only
through its `index.ts`. `src/ui` uses the bots only through `src/bots/index.ts`.
Everything of M2 stays, with the additions below.

**Looking ahead.** A faster way to try moves, only for a bot that looks ahead. The
moves that are really played still go through `playMove`.

```ts
// src/rules
type LookAheadMove = Move & { readonly captured: PieceType | null } // 'pawn' for en passant

// One position that changes with each move, unlike a GameState. It knows nothing of
// repetitions or the 50 and 75 moves.
type LookAhead = {
  readonly turn: Color
  legalMoves(): LookAheadMove[]     // empty at checkmate and stalemate
  hasLegalMove(): boolean           // the same as legalMoves().length > 0, but faster
  isCheck(): boolean
  isInsufficientMaterial(): boolean // the same answer as the rules of M2
  play(move: LookAheadMove): void   // only a move that legalMoves() gave for this position
  undo(): void                      // takes back the last play(), throws if there is none
}

// Starts from the position of this state, which it never changes.
startLookAhead(state: GameState): LookAhead
```

**The bots.** All three work through one type. The page lists whatever is in `bots`.

```ts
// src/bots
type BotName = 'random' | 'greedy' | 'thinker'

type Score =
  | { kind: 'chance'; oneIn: number }  // Random: the number of legal moves
  // Greedy: the points this move wins. Thinker: the value of all its pieces on the
  // board minus that of all pieces of the other side, as they stand after the three
  // single moves, if both sides play their best. Not what was won on the way.
  | { kind: 'points'; points: number }
  // Thinker only. After how many single moves the game ends, counting this one as 1.
  | { kind: 'checkmate'; winner: Color; after: number }

type ScoredMove = { readonly move: LegalMove; readonly score: Score }

type BotChoice = {
  readonly options: readonly ScoredMove[] // every legal move, the best first
  readonly equallyGood: number            // how many share the best score, at least 1
}                                         // the bot plays options[0]

type Bot = {
  readonly name: BotName
  readonly label: string // 'Random', as the player sees it
  // `random` gives numbers from 0 up to but not including 1, like Math.random.
  // Throws if the game has ended.
  choose(state: GameState, random: () => number): BotChoice
}

const bots: readonly Bot[] // Random, Greedy, Thinker, in this order

// Always gives the same numbers for the same seed.
createRandom(seed: number): () => number
```

The order of the scores, from the best: the bot gives checkmate, sooner before later;
points, from high to low; the bot is checkmated. Moves with the same score are in
random order, each order with the same chance, so the bot and the panel use the same
list. For Thinker, a draw that ends the game within the three moves is 0 points: a side
that is a queen behind prefers a stalemate (0) to a quiet move (−9). Every score is
exact: a bot may skip work only if that changes no score.

**The players.** `src/ui/game.ts` knows who plays each side, so that M4 only has to let
the player choose it.

```ts
// src/ui/game.ts
type Player = 'person' | BotName

type BotTurn = {
  readonly bot: BotName
  readonly before: GameState // in which the bot chose
  readonly choice: BotChoice
}

// GameEvent gets one more: 'new-player', which has no sound.

type CurrentGame = {
  // ...everything of M2. `pickUp` now also does nothing when a bot has the move.
  readonly players: Readonly<Record<Color, Player>>
  readonly canClaimDraw: boolean       // there is a claim, and a person has the move
  readonly lastBotTurn: BotTurn | null // null before the first, and after startAgain
  // Gives 'new-player'. Nothing happens if this already is the player. Clears the
  // selection if this side has the move. The game goes on.
  setPlayer(color: Color, player: Player): void
  // Plays options[0] and keeps the turn as lastBotTurn. Gives the same event as play().
  playBotTurn(turn: BotTurn): void
}

createGame(start: GameState, players: Record<Color, Player>): CurrentGame
```

`claimDraw` throws when `canClaimDraw` is false. `startAgain` keeps the players.

`src/ui/bot-turns.ts` waits and lets the bot move. The pause is in `src/settings.ts`.
When it ends, the bot that is the player at that moment chooses. If the game has
changed since the pause began, nothing is played.

```ts
// src/ui/bot-turns.ts
// Also starts at once if a bot has the move now.
letBotsPlay(game: CurrentGame, random: () => number): void
```

**What the page tests use.** New are:

- A `<select>` with the name "Opponent", with the labels of the bots. Without a bot,
  nothing in it is selected.
- A button "Scores" with `aria-pressed`, which is `true` when the panel is shown
- The panel, an element with the role `region` and the name "Bot scores". It is on the
  page, and empty of moves, before the first bot move.
- In it, `data-option="g8f6"` on each move, or `data-option="a2a1-queen"` for a
  promotion, in the order of the bot. How a move is written for the player is a matter of
  taste: M3 uses a temporary form, and the move list of M4 will use the one chosen.
- In it, `data-played="true"` on the move the bot played
- The text of a score, in an element with `data-score` inside its move: "1 in 20" for a
  chance, "+3", "0" or "−3" for points, and for a checkmate "Checkmate" (after 1),
  "Checkmate in 2" (after 3) or "Gets checkmated" (by the other side)
- An element with `data-equally-good="12"`, whose text says the same
- `/?opponent=greedy`, or the name of another bot, opens the page with that bot, and
  `/?opponent=none` without one, so that the test moves both sides as in M2.
  `/?seed=7` gives the bots `createRandom(7)` instead of `Math.random`. Both can be
  combined with `position`, are for tests only like it, and give an error if the value
  is not valid.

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
