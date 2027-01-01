import { startLookAhead } from '../rules'
import type {
  Color,
  LegalMove,
  LookAhead,
  LookAheadMove,
  Position,
} from '../rules'
import { PIECE_VALUES } from './piece-values'
import { rankMoves } from './rank-moves'
import type { Bot, Score } from './types'

// While thinking, a score is one number that is higher when it is better for the bot:
// - points, as they are
// - the bot gives checkmate: CHECKMATE, minus the number of single moves it took
// - the bot is checkmated: the same number below zero
// All pieces together are never worth this much.
const CHECKMATE = 1000
const DRAW = 0

/**
 * Looks three single moves ahead: its own move, the reply, and its own next move. It
 * assumes that both sides play their best, and counts the pieces left at the end.
 */
export const thinker: Bot = {
  name: 'thinker',
  label: 'Thinker',
  choose(state, random) {
    const board = startLookAhead(state)
    const ownMoves = board.legalMoves()
    const points = countPoints(state.position, state.turn)

    function scoreOf(move: LegalMove): Score {
      const ownMove = ownMoves.find((other) => isSameMove(move, other))!
      board.play(ownMove)
      const score = scoreBestReply(board, points + pointsWon(ownMove))
      board.undo()
      return describe(score, state.turn)
    }

    return rankMoves(state, scoreOf, random)
  },
}

/** After the bot's move: the score if the other side replies as well as it can. */
function scoreBestReply(board: LookAhead, points: number): number {
  const end = scoreOfEnd(board, 1)
  if (end !== null) return end

  let lowest = Infinity
  for (const reply of board.legalMoves()) {
    board.play(reply)
    const score = scoreNextMove(board, points - pointsWon(reply), lowest)
    board.undo()
    lowest = Math.min(lowest, score)
  }
  return lowest
}

/**
 * After the reply: the score of the bot's best next move. The other side already has a
 * reply that gives `lowest`. Once the bot can get that much here too, this reply is no
 * better for the other side, so the rest of the moves cannot change the outcome.
 */
function scoreNextMove(
  board: LookAhead,
  points: number,
  lowest: number,
): number {
  const end = scoreOfEnd(board, 2)
  if (end !== null) return end

  let highest = -Infinity
  for (const move of board.legalMoves()) {
    board.play(move)
    const score = scoreOfEnd(board, 3) ?? points + pointsWon(move)
    board.undo()
    highest = Math.max(highest, score)
    if (highest >= lowest) break
  }
  return highest
}

/** The score if the game ends here, after this many single moves. Otherwise null. */
function scoreOfEnd(board: LookAhead, after: 1 | 2 | 3): number | null {
  if (!board.hasLegalMove()) {
    if (!board.isCheck()) return DRAW // stalemate
    // The second move is the reply, so then the bot is the one that is checkmated.
    return after === 2 ? after - CHECKMATE : CHECKMATE - after
  }
  return board.isInsufficientMaterial() ? DRAW : null
}

/** The value of all pieces of this color, minus that of all pieces of the other. */
function countPoints(position: Position, color: Color): number {
  let points = 0
  for (const piece of position.values()) {
    const value = PIECE_VALUES[piece.type]
    points += piece.color === color ? value : -value
  }
  return points
}

/** What this move changes in the points of the side that plays it. */
function pointsWon({ captured, promotion }: LookAheadMove): number {
  let points = 0
  if (captured) points += PIECE_VALUES[captured]
  if (promotion) points += PIECE_VALUES[promotion] - PIECE_VALUES.pawn
  return points
}

function isSameMove(a: LegalMove, b: LookAheadMove): boolean {
  return a.from === b.from && a.to === b.to && a.promotion === b.promotion
}

/** Writes the number as a score that the player can read. */
function describe(score: number, bot: Color): Score {
  const after = CHECKMATE - Math.abs(score)
  if (after > 3) return { kind: 'points', points: score }
  const other = bot === 'white' ? 'black' : 'white'
  return { kind: 'checkmate', winner: score > 0 ? bot : other, after }
}
