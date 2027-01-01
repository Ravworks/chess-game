# Decisions

What has been settled, and why. Newest first.

- Only the director edits this file. Workers propose a decision in a
  comment on their issue.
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

## D-20: The sounds are soft knocks on wood
- **Date:** 2027-01-01
- **Decided by:** human, "for now" (#23)
- **Why:** They sound like pieces on a wooden board, and were made to be the least
  tiring. New sounds should fit them.
- **Rejected:** Bells: more musical, but further from a real board. Drops: playful,
  and more like an app. All three are in `docs/taste/sounds`.
- **Reconsider if:** the sounds become tiring, or are refined in M6.

## D-19: A king in check has a red glow
- **Date:** 2027-01-01
- **Decided by:** human, "for now" (#21)
- **Why:** It stands out at once, differs from the sharp red corners of a capture, and
  leaves the yellow of a selected king visible.
- **Rejected:** A red ring: flatter, but takes up less space. A red square: the hardest
  to miss, but it hides the yellow. Pictures of all three are in
  `docs/taste/check-mark`.
- **Reconsider if:** the look is refined in M6.

## D-18: Dots, red corners and blue squares mark the moves
- **Date:** 2027-01-01
- **Decided by:** human, "for now" (#20)
- **Why:** A dot where a piece may go, red corners around a capture, and soft blue
  squares for the last move. It stays calm even for a queen with many moves.
- **Rejected:** Whole coloured squares: they colour a large part of the board. Dots and
  green rings: captures are easier to overlook. Pictures of all three are in
  `docs/taste/move-marks`.
- **Reconsider if:** the look is refined in M6.

## D-17: Another bot takes over the game that is going on
- **Date:** 2027-01-01
- **Decided by:** human
- **Why:** Choosing another bot during a game should not wipe out the game by accident.
  It also lets the player compare bots in the same position.
- **Rejected:** Starting a new game: clearer whom you won against, but easy to do by
  mistake.
- **Reconsider if:** the game setup of M4 makes it confusing.

## D-16: Our own fast look-ahead, only for thinking
- **Date:** 2027-01-01
- **Decided by:** human, on the advice of the director
- **Why:** The panel shows real scores, so Thinker must work out every move exactly. In
  a rough trial in three positions, that took chess.js 0.2 to 2 seconds a move, and a
  small version of our own at most 0.03, with the same scores. chess.js still decides
  every move that is played (D-5), and tests compare the two, so a mistake in ours
  cannot put an illegal move on the board.
- **Rejected:** The hidden parts of chess.js: less code and at most 0.4 seconds, but an
  update could break them. Searching in the background: the page would not freeze, but
  the bot would still be slow.
- **Reconsider if:** the two turn out to be hard to keep the same.

## D-15: Thinker prefers the quickest checkmate
- **Date:** 2027-01-01
- **Decided by:** human
- **Why:** D-9 makes every checkmate equally good. Thinker could then keep postponing a
  win it already has.
- **Rejected:** Treating them the same: one rule less, but it looks like a mistake.
- **Reconsider if:** Thinker looks further ahead.

## D-14: Which sounds there are
- **Date:** 2027-01-01
- **Decided by:** human
- **Why:** A move, a capture, a check and the end of the game each have a sound. The
  human also wants to hear it when a piece is picked up to see where it may go, and
  when it is released again. One move plays only its most important sound, and all
  sound can be switched off, to keep the game calm.
- **Rejected:** Sounds for moves only: quieter, but looking at a piece's moves would
  give no response.
- **Reconsider if:** the sounds become tiring in a long game.

## D-13: Pieces do not slide, the last move is highlighted
- **Date:** 2027-01-01
- **Decided by:** human
- **Why:** The human does not need sliding pieces. Highlighting the square a piece
  came from and the one it went to shows the same thing, and keeps showing it after
  the move. Apply this to every move that appears on the board, so also to bots,
  undo and the replay.
- **Rejected:** Pieces that slide to their new square, as first planned for M2.
- **Reconsider if:** the moves of a bot are hard to follow.

## D-12: The selected square turns yellow
- **Date:** 2027-01-01
- **Decided by:** human, who said that M1 "looks good as is for now" (#10)
- **Why:** It is clear at a glance, stays flat and calm, and also shows where a
  dragged piece came from. Prefer a coloured square for similar marks too.
- **Rejected:** A ring inside the square: busier. A lifted piece with a shadow:
  easier to overlook. Pictures of all three are in `docs/taste/selected-piece`.
- **Reconsider if:** it is hard to tell apart from the marks that M2 adds, or the
  look is refined in M6.

## D-11: A soft green and cream board
- **Date:** 2027-01-01
- **Decided by:** human, who said that M1 "looks good as is for now" (#8)
- **Why:** It is calm without looking old-fashioned, and both colours of piece stand
  out on both kinds of square. New colours must fit this one.
- **Rejected:** Brown wood: the most familiar. Blue-grey on a dark page: black pieces
  stand out less. Pictures of all three are in `docs/taste/board-look`.
- **Reconsider if:** the look is refined in M6.

## D-10: Details of game setup, arrows and replay
- **Status:** to be confirmed when M4 and M5 are planned
- **Date:** 2026-12-31
- **Decided by:** director
- **Why:** These are the simplest readings of what the human asked for.
  - Undo takes back the player's last move and the bot's answer to it.
  - When two bots play, the player can pause, to study a move.
  - Arrows are drawn with the right mouse button. They stay until the player
    clears them or a new game starts, and never affect the game.
  - The replay covers the game that just ended. It is gone when the next game
    starts or the page closes, because saved games are out of scope.
- **Rejected:** Clearing the arrows after every move: tidier, but it wipes out a
  plan of several moves.
- **Reconsider if:** the human expects something else when trying them.

## D-9: How the bots score their moves
- **Date:** 2026-12-31
- **Decided by:** director. The human agreed with the idea of each bot on 2027-01-01.
  D-15 adds to it.
- **Why:** Each score must be simple enough to check by hand. Pieces count as
  pawn 1, knight 3, bishop 3, rook 5 and queen 9.
  - Random gives every legal move the same chance.
  - Greedy counts the captured piece, plus the value gained by a promotion.
  - Thinker looks 3 single moves ahead: its own, the reply, and its own again. It
    assumes both sides play their best and compares the pieces left at the end.
    Checkmate beats any number of pieces, and a draw counts as 0.
  - Equal best moves are chosen between at random. The panel shows the played
    move and up to four others, and says how many were equally good.
- **Rejected:** Also counting the position of pieces: stronger play, but scores
  that are hard to explain.
- **Known limits:** Thinker does not look past its last move, so it can take a
  protected piece there and miss that it will be taken back. It has no opinion
  about quiet positions, so it plays those at random. It sees a draw by stalemate or
  too few pieces, but not by repetition or the 75-move rule.
- **Reconsider if:** the human finds the bots too weak, too strong or too alike.

## D-8: Start with a board without rules
- **Date:** 2026-12-31
- **Decided by:** human
- **Why:** The first milestone is about the basic layout and moving pieces, so
  there is something to look at and judge early. The rules follow in M2, and the
  bots in M3 because they need the rules to know which moves they may choose.
- **Rejected:** Starting with a game against Random: closer to real chess, but it
  takes longer before there is anything to try.
- **Reconsider if:** the human wants a different order.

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
- **Decided by:** director, confirmed by the human on 2027-01-01. D-16 adds to it.
- **Why:** Playing without rule errors is a main measure of success, and this
  small, free library (BSD-2-Clause) is widely used for exactly this. It stays
  behind our own `src/rules`, so it can be replaced without touching the rest.
  In quick trials, a search like Thinker's took between 1 and 4 seconds in busy
  positions, so its speed needs a real test before M3 depends on it.
- **Rejected:** Writing the rules ourselves: a good exercise and faster to
  search, but more work and a much larger chance of rule errors.
- **Watch out:** `moves({ verbose: true })` made the same kind of search
  several times slower, so do not use it inside Thinker's search. The library treats
  three repetitions and 50 moves as the end of the game. Our rules do not (D-4),
  so do not use its `isGameOver()` or `isDraw()`. Its `isThreefoldRepetition()`
  (version 1.4.0) misses a repetition when a pawn next to the last move cannot take
  en passant because it is pinned. The first four fields of its `fen()` are right
  there, so count positions by those.
- **Reconsider if:** Thinker is too slow, or should look further ahead.

## D-4: Draws follow the official rules, with a claim button
- **Date:** 2026-12-31
- **Decided by:** director, confirmed by the human on 2027-01-01
- **Why:** The human asked for the official rules. There, three repetitions or
  50 moves without a capture or pawn move only give a player the right to claim
  a draw. The game ends by itself at five repetitions or 75 moves. Bots do not
  claim, because that would need a second idea to explain.
- **Rejected:** Ending the game at three repetitions or 50 moves: simpler, and
  common on chess sites, but not the official rule.
- **Known limits:** A claim is possible once the position is on the board, not
  by announcing a move that would cause it. Some rare blocked positions where
  nobody can win should end at once, but the library does not recognise them.
  They end by repetition or at 75 moves.
- **Reconsider if:** bot games feel endless.

## D-3: The game shows scores instead of a sentence
- **Date:** 2026-12-31
- **Decided by:** human
- **Why:** The human wants to see how the bot rated its move among other options,
  using the bot's own logic. The scores come straight from the decision, so they
  cannot tell a different story from what the bot did.
- **Rejected:** A sentence such as "I took your knight because it was worth the
  most": friendlier to read, but it hides the comparison.
- **Reconsider if:** the scores do not make the moves understandable.

## D-2: Three bots with one idea each
- **Date:** 2026-12-31
- **Decided by:** human
- **Why:** The bots should differ in difficulty, not be too difficult, and above
  all have logic that is clear to explain. Random, Greedy and Thinker each add
  one idea to the one before.
- **Rejected:** A strong engine such as Stockfish with a difficulty slider, or an
  AI model: neither can show simple, honest reasons for its moves.
- **Reconsider if:** the human finds the bots too weak, too strong or too alike.

## D-1: Single player, with bots able to play each other
- **Date:** 2026-12-31
- **Decided by:** human
- **Why:** The game is one player against a bot. The human also wants to choose
  bots for both sides and watch them.
- **Rejected:** Two people on one computer, or online: not asked for. Online play
  would also need a server and accounts.
- **Reconsider if:** the human asks for it.
