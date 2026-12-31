# Decisions

What has been settled, and why. Newest first.

- Only the director edits this file. Workers propose a decision in their pull
  request.
- Record a choice if someone could reasonably have chosen differently and it
  would be costly to change later. Skip the small ones.
- Do not reopen a decision unless its "Reconsider if" has happened. To replace
  one, add a new entry and mark the old one as replaced.

<!-- Copy this for each entry:

## D-1: Short statement of the decision
- **Date:** YYYY-MM-DD
- **Decided by:** human or director
- **Why:**
- **Rejected:** the alternatives, and what was wrong with each
- **Reconsider if:**

-->

## D-7: No user interface framework
- **Date:** 2026-12-31
- **Decided by:** director
- **Why:** The screen is one board and a few panels. The browser can draw and
  animate those by itself, which leaves less to learn, install and explain.
- **Rejected:** React or a similar framework: useful for many changing screens,
  but an extra layer here. A game engine such as Phaser: made for constant
  movement, and it makes ordinary text and buttons harder.
- **Reconsider if:** keeping the panels in step with the game becomes a repeated
  source of bugs.

## D-6: TypeScript and Vite, running locally
- **Date:** 2026-12-31
- **Decided by:** director
- **Why:** TypeScript is JavaScript, the language of browsers, with a check that
  the parts of the code fit together. That catches many mistakes by agents
  before anything runs. Vite starts the game with one command and can later
  produce plain files that any web host can serve.
- **Rejected:** Plain JavaScript: no extra step, but it finds mistakes later. A
  desktop app or a game with its own server: more to install and maintain, with
  no benefit for a single-player browser game.
- **Reconsider if:** the game needs online play or accounts.

## D-5: Use chess.js for the rules
- **Date:** 2026-12-31
- **Decided by:** director
- **Why:** Playing without rule errors is a main measure of success, and this
  small, free library (BSD-2-Clause) is widely used for exactly this. It stays
  behind our own `src/rules`, so it can be replaced without touching the rest.
  A quick trial of Thinker's search in two busy positions took about 1.4 seconds
  or less with its public functions.
- **Rejected:** Writing the rules ourselves: a good exercise and faster to
  search, but more work and a much larger chance of rule errors.
- **Watch out:** `moves({ verbose: true })` made the same kind of search about
  ten times slower, so do not use it inside Thinker's search. The library treats
  three repetitions and 50 moves as the end of the game. Our rules do not (D-4),
  so do not use its `isGameOver()` or `isDraw()`.
- **Reconsider if:** Thinker cannot meet AC-12, or should look further ahead.

## D-4: Draws follow the official rules, with a claim button
- **Date:** 2026-12-31
- **Decided by:** director
- **Why:** The human asked for the official rules. There, three repetitions or
  50 moves without a capture or pawn move only give a player the right to claim
  a draw. The game ends by itself at five repetitions or 75 moves. Bots do not
  claim, because that would need a second idea to explain.
- **Rejected:** Ending the game at three repetitions or 50 moves: simpler, and
  common on chess sites, but not the official rule.
- **Known limits:** A claim is possible once the position is on the board, not
  by announcing a move that would cause it. Some rare blocked positions where
  nobody can win are not recognised at once. They end by repetition or at 75
  moves.
- **Reconsider if:** bot games feel endless.

## D-3: The game shows scores instead of a sentence
- **Date:** 2026-12-31
- **Decided by:** human
- **Why:** The human wants to see how the bot rated its move among other options,
  using the bot's own logic. The scores come straight from the decision, so they
  cannot tell a different story from what the bot did.
- **Rejected:** A sentence such as "I took your knight because it was worth the
  most": friendlier to read, but it hides the comparison.
- **Reconsider if:** the scores do not make the moves understandable (AC-13).

## D-2: Three bots with one idea each
- **Date:** 2026-12-31
- **Decided by:** human
- **Why:** The bots should differ in difficulty, not be too difficult, and above
  all have logic that is clear to explain. Random, Greedy and Thinker each add
  one idea to the one before. The director chose the details: Greedy also counts
  the value gained by a promotion, and Thinker counts only material.
- **Rejected:** A strong engine such as Stockfish with a difficulty slider, or an
  AI model: neither can show simple, honest reasons for its moves.
- **Known limits:** Thinker does not look past its last move, so it can take a
  protected piece there and miss that it will be taken back. It also has no
  opinion about quiet positions, so it plays those at random.
- **Reconsider if:** the human finds the bots too weak, too strong or too alike.

## D-1: Single player, with bots able to play each other
- **Date:** 2026-12-31
- **Decided by:** human
- **Why:** The game is one player against a bot. The human also wants to choose
  bots for both sides and watch them.
- **Rejected:** Two people on one computer, or online: not asked for. Online play
  would also need a server and accounts.
- **Reconsider if:** the human asks for it.
