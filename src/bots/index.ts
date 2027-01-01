// Everything the rest of the game may use from the bots.
import { greedy } from './greedy'
import { random } from './random'
import { thinker } from './thinker'
import type { Bot } from './types'

export type { Bot, BotChoice, BotName, Score, ScoredMove } from './types'
export { createRandom } from './create-random'

/** In the order in which the player sees them. */
export const bots: readonly Bot[] = [random, greedy, thinker]
