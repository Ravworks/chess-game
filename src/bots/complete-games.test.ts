import { expect, test } from 'vitest'
import { playMove, startGame } from '../rules'
import type { GameState, LegalMove } from '../rules'
import { bots, createRandom } from '.'
import type { Bot } from '.'

const SEEDS = [1, 2, 3, 4, 5]
// Thinker takes much longer to choose, so each pairing with it plays one game.
const THINKER_SEEDS = [1]

// Far more than a game should take. The 75-move rule ends every game, but without a
// limit here, a mistake in it would make this test run forever.
const MOST_MOVES = 5000

/** Plays one game from the official start. `playMove` throws on an illegal move. */
function playGame(white: Bot, black: Bot, seed: number) {
  const random = createRandom(seed)
  const moves: LegalMove[] = []
  let state: GameState = startGame()
  while (!state.result && moves.length < MOST_MOVES) {
    const bot = state.turn === 'white' ? white : black
    const { move } = bot.choose(state, random).options[0]!
    state = playMove(state, move)
    moves.push(move)
  }
  return { moves, result: state.result }
}

const pairings = bots.flatMap((white) =>
  bots.map((black) => ({ white, black })),
)

test.each(pairings)(
  'complete games of $white.label against $black.label',
  ({ white, black }) => {
    const hasThinker = [white, black].some(({ name }) => name === 'thinker')
    const seeds = hasThinker ? THINKER_SEEDS : SEEDS
    const games = seeds.map((seed) => playGame(white, black, seed))
    for (const { result } of games) expect(result).not.toBeNull()

    // The same seed gives the same game, and another seed another one. Repeating one
    // game is enough, and keeps the test short.
    expect(playGame(white, black, seeds[0]!)).toEqual(games[0])
    const different = new Set(games.map(({ moves }) => JSON.stringify(moves)))
    expect(different.size).toBe(seeds.length)
  },
  60_000,
)
