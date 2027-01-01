// What the tests can set in the address of the page, such as /?opponent=greedy&seed=7.
// Nothing on the page mentions it. A value that is not valid is an error.
import { bots, createRandom } from './bots'
import { startGame } from './rules'
import type { GameState } from './rules'
import type { Player } from './ui/game'

const HIGHEST_SEED = 2 ** 32 - 1

type Opening = {
  start: GameState
  opponent: Player // plays Black
  random: () => number // for the bots
}

/** Reads the part of the address from the question mark on. It may be empty. */
export function readAddress(search: string): Opening {
  const values = new URLSearchParams(search)
  return {
    start: startGame(values.get('position') ?? undefined),
    opponent: readOpponent(values.get('opponent') ?? 'random'),
    random: readRandom(values.get('seed')),
  }
}

function readOpponent(value: string): Player {
  if (value === 'none') return 'person'
  const bot = bots.find(({ name }) => name === value)
  if (!bot) throw new Error(`Invalid opponent: "${value}"`)
  return bot.name
}

function readRandom(seed: string | null): () => number {
  if (seed === null) return Math.random
  // createRandom does not check this itself.
  if (!/^\d+$/.test(seed) || Number(seed) > HIGHEST_SEED) {
    throw new Error(`Invalid seed: "${seed}"`)
  }
  return createRandom(Number(seed))
}
