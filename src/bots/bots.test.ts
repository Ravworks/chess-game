import { describe, expect, test } from 'vitest'
import { playMove, startGame } from '../rules'
import type { GameState, LegalMove } from '../rules'
import { bots, createRandom } from '.'
import type { Bot, BotName } from '.'

const BUSY =
  'r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1'
const CHECKMATED = 'R5k1/5ppp/8/8/8/8/8/4K3 b - - 0 1'

function findBot(name: BotName): Bot {
  return bots.find((bot) => bot.name === name)!
}

/** Writes a move as 'e2e4' or 'e7e8-queen'. */
function write({ from, to, promotion }: LegalMove): string {
  return from + to + (promotion ? `-${promotion}` : '')
}

/** How often the bot plays each move. */
function countPlayed(bot: Bot, state: GameState, times: number) {
  const random = createRandom(1)
  const counts = new Map<string, number>()
  for (let i = 0; i < times; i++) {
    const move = write(bot.choose(state, random).options[0]!.move)
    counts.set(move, (counts.get(move) ?? 0) + 1)
  }
  return counts
}

test('the bots are in the order in which the player sees them', () => {
  expect(bots.map(({ name, label }) => [name, label])).toEqual([
    ['random', 'Random'], ['greedy', 'Greedy'], ['thinker', 'Thinker'],
  ])
})

describe.each(bots)('$label', (bot) => {
  test.each([
    ['the start', undefined],
    ['a busy position', BUSY],
    ['promotions', '3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1'],
  ])('has every legal move once, from %s', (_name, fen) => {
    const state = startGame(fen)
    const { options } = bot.choose(state, createRandom(1))
    expect(options.map(({ move }) => write(move)).sort()).toEqual(
      state.legalMoves.map(write).sort(),
    )
  })

  test('never changes the state', () => {
    const state = startGame(BUSY)
    const copy = structuredClone(state)
    bot.choose(state, createRandom(1))
    expect(state).toEqual(copy)
  })

  test('throws when the game has ended', () => {
    expect(() => bot.choose(startGame(CHECKMATED), Math.random)).toThrow(
      'The game has ended',
    )
  })
})

describe('Random', () => {
  const random = findBot('random')

  test.each([
    ['the start', undefined, 20],
    ['a busy position', BUSY, 48],
  ])('gives every move the same chance, from %s', (_name, fen, count) => {
    const choice = random.choose(startGame(fen), createRandom(1))
    expect(choice.equallyGood).toBe(count)
    for (const { score } of choice.options) {
      expect(score).toEqual({ kind: 'chance', oneIn: count })
    }
  })

  test('plays every move about equally often, captures included', () => {
    const state = startGame(BUSY)
    const counts = countPlayed(random, state, 48 * 500)
    expect([...counts.keys()].sort()).toEqual(state.legalMoves.map(write).sort())
    for (const count of counts.values()) {
      expect(count).toBeGreaterThan(400)
      expect(count).toBeLessThan(600)
    }
  })
})

describe('Greedy', () => {
  const greedy = findBot('greedy')

  /** The points of each move, without the moves that win nothing. */
  function winningMoves(state: GameState) {
    const { options } = greedy.choose(state, createRandom(1))
    return Object.fromEntries(
      options.flatMap(({ move, score }) => {
        if (score.kind !== 'points') throw new Error('Greedy counts in points')
        return score.points === 0 ? [] : [[write(move), score.points]]
      }),
    )
  }

  test('counts the value of the piece it takes', () => {
    // The king can take the pawn, and the queen one piece in each direction.
    const state = startGame('7k/8/1q1r1b2/8/1n1Q4/8/3pK3/8 w - - 0 1')
    expect(winningMoves(state)).toEqual({
      d4b6: 9, d4d6: 5, d4f6: 3, d4b4: 3, d4d2: 1, e2d2: 1,
    })
  })

  test('counts a pawn for en passant', () => {
    const before = startGame('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1')
    const state = playMove(before, { from: 'e2', to: 'e4' })
    expect(winningMoves(state)).toEqual({ d4e3: 1 })
  })

  test('counts what a promotion adds, together with a capture', () => {
    const state = startGame('3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1')
    expect(winningMoves(state)).toEqual({
      'e7e8-queen': 8, 'e7e8-rook': 4, 'e7e8-bishop': 2, 'e7e8-knight': 2,
      'e7d8-queen': 13, 'e7d8-rook': 9, 'e7d8-bishop': 7, 'e7d8-knight': 7,
    })
  })

  test('wins nothing with castling', () => {
    const state = startGame('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1')
    expect(state.legalMoves.map(write)).toEqual(
      expect.arrayContaining(['e1g1', 'e1c1']),
    )
    expect(winningMoves(state)).toEqual({})
  })

  test('plays each of the best moves, and no other', () => {
    // Either rook can take a queen. The pawn can only take a knight.
    const state = startGame('q6q/8/8/4k3/8/2n5/3P4/R3K2R w - - 0 1')
    const counts = countPlayed(greedy, state, 200)
    expect([...counts.keys()].sort()).toEqual(['a1a8', 'h1h8'])
    for (const count of counts.values()) expect(count).toBeGreaterThan(70)
    expect(greedy.choose(state, createRandom(1)).equallyGood).toBe(2)
  })
})
