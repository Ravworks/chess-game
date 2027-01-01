import { rankMoves } from './rank-moves'
import type { Bot } from './types'

/** Plays any legal move, each with the same chance. */
export const random: Bot = {
  name: 'random',
  label: 'Random',
  choose(state, random) {
    const oneIn = state.legalMoves.length
    return rankMoves(state, () => ({ kind: 'chance', oneIn }), random)
  },
}
