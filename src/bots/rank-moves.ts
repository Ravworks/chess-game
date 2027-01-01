import type { Color, GameState, LegalMove } from '../rules'
import type { BotChoice, Score } from './types'

// More than all pieces together could ever be worth.
const CHECKMATE = 1000

/**
 * Scores every legal move and puts the best first. Moves with the same score are in
 * random order, each order with the same chance. Throws if the game has ended.
 */
export function rankMoves(
  state: GameState,
  scoreOf: (move: LegalMove) => Score,
  random: () => number,
): BotChoice {
  if (state.result) throw new Error('The game has ended, so there is no move')

  const ranked = state.legalMoves.map((move) => {
    const score = scoreOf(move)
    return { option: { move, score }, rank: rankOf(score, state.turn) }
  })
  // Sorting keeps the order of equal moves, so shuffling first is enough.
  shuffle(ranked, random)
  ranked.sort((a, b) => b.rank - a.rank)

  return {
    options: ranked.map(({ option }) => option),
    equallyGood: ranked.filter(({ rank }) => rank === ranked[0]!.rank).length,
  }
}

/** A number that is higher for a better score, for a bot that plays `color`. */
function rankOf(score: Score, color: Color): number {
  switch (score.kind) {
    case 'chance':
      return 0 // all moves are equal
    case 'points':
      return score.points
    case 'checkmate':
      // Winning is better sooner, and losing is better later.
      return score.winner === color
        ? CHECKMATE - score.after
        : score.after - CHECKMATE
  }
}

/** Changes the order of the list itself (the Fisher-Yates shuffle). */
function shuffle<T>(list: T[], random: () => number): void {
  for (let last = list.length - 1; last > 0; last--) {
    const pick = Math.floor(random() * (last + 1))
    const picked = list[pick]!
    list[pick] = list[last]!
    list[last] = picked
  }
}
