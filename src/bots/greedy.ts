import type { LegalMove, Position } from '../rules'
import { PIECE_VALUES } from './piece-values'
import { rankMoves } from './rank-moves'
import type { Bot } from './types'

/** Plays the move that wins the most points at once. */
export const greedy: Bot = {
  name: 'greedy',
  label: 'Greedy',
  choose(state, random) {
    return rankMoves(
      state,
      (move) => ({ kind: 'points', points: pointsWon(state.position, move) }),
      random,
    )
  },
}

function pointsWon(position: Position, move: LegalMove): number {
  let points = 0
  if (move.isCapture) {
    // With en passant, the pawn that is taken is not on the square of arrival.
    const captured = position.get(move.to)?.type ?? 'pawn'
    points += PIECE_VALUES[captured]
  }
  if (move.promotion) {
    points += PIECE_VALUES[move.promotion] - PIECE_VALUES.pawn
  }
  return points
}
