import { describe, expect, test } from 'vitest'
import { claimDraw, startGame } from '../rules'
import type { Color, GameState } from '../rules'
import { createRandom } from '.'
import { rankMoves } from './rank-moves'
import type { Score } from './types'

const WHITE_HAS_6_MOVES = '4k3/8/8/8/8/8/P6P/7K w - - 0 1'
const BLACK_HAS_6_MOVES = '7k/p6p/8/8/8/8/8/4K3 b - - 0 1'
const WHITE_HAS_3_MOVES = '8/8/8/8/8/k7/7P/K7 w - - 0 1'

const points = (points: number): Score => ({ kind: 'points', points })
const checkmate = (winner: Color, after: number): Score => ({
  kind: 'checkmate', winner, after,
})

/** Ranks the legal moves, after giving the first one the first score, and so on. */
function rank(state: GameState, scores: Score[], random: () => number) {
  expect(state.legalMoves).toHaveLength(scores.length)
  const scoreOf = new Map(
    state.legalMoves.map((move, index) => [move, scores[index]!]),
  )
  return rankMoves(state, (move) => scoreOf.get(move)!, random)
}

describe('the order of the scores', () => {
  test.each([
    ['white', 'black', WHITE_HAS_6_MOVES],
    ['black', 'white', BLACK_HAS_6_MOVES],
  ] as const)('for %s', (bot, other, fen) => {
    const bestFirst = [
      checkmate(bot, 1),
      checkmate(bot, 3),
      points(103), // nine queens and all other pieces against a bare king
      points(0),
      points(-103),
      checkmate(other, 2),
    ]
    for (const given of [bestFirst, bestFirst.toReversed()]) {
      const choice = rank(startGame(fen), given, createRandom(1))
      expect(choice.options.map(({ score }) => score)).toEqual(bestFirst)
      expect(choice.equallyGood).toBe(1)
    }
  })
})

test('counts only the moves that share the best score', () => {
  const given = [points(0), points(3), points(0), points(3), points(1), points(0)]
  const choice = rank(startGame(WHITE_HAS_6_MOVES), given, createRandom(1))
  expect(choice.equallyGood).toBe(2)
})

test('equal moves come in every order, each about equally often', () => {
  const state = startGame(WHITE_HAS_3_MOVES)
  const random = createRandom(1)
  const counts = new Map<string, number>()
  for (let i = 0; i < 6000; i++) {
    const { options } = rank(state, [points(0), points(0), points(0)], random)
    const order = options.map(({ move }) => move.to).join(' ')
    counts.set(order, (counts.get(order) ?? 0) + 1)
  }
  expect(counts.size).toBe(6) // 3 × 2 × 1 orders, so about 1000 times each
  for (const count of counts.values()) {
    expect(count).toBeGreaterThan(850)
    expect(count).toBeLessThan(1150)
  }
})

test('equal moves below the best are in random order too', () => {
  const state = startGame(WHITE_HAS_3_MOVES)
  const random = createRandom(1)
  const orders = new Set<string>()
  for (let i = 0; i < 100; i++) {
    const { options } = rank(state, [points(0), points(1), points(0)], random)
    orders.add(options.map(({ move }) => move.to).join(' '))
  }
  expect(orders.size).toBe(2)
})

test('throws when the game has ended, also by a claim', () => {
  const claimed = claimDraw(startGame('4k3/8/8/8/8/8/8/R3K3 w - - 100 90'))
  expect(() => rankMoves(claimed, () => points(0), Math.random)).toThrow(
    'The game has ended',
  )
})
