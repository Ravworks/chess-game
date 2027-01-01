// The types from the Interfaces section of docs/spec.md.
import type { Color, GameState, LegalMove } from '../rules'

export type BotName = 'random' | 'greedy' | 'thinker'

export type Score =
  | { kind: 'chance'; oneIn: number }  // Random: the number of legal moves
  // Greedy: the points this move wins. Thinker: the value of all its pieces on the
  // board minus that of all pieces of the other side, as they stand after the three
  // single moves, if both sides play their best. Not what was won on the way.
  | { kind: 'points'; points: number }
  // Thinker only. After how many single moves the game ends, counting this one as 1.
  | { kind: 'checkmate'; winner: Color; after: number }

export type ScoredMove = { readonly move: LegalMove; readonly score: Score }

export type BotChoice = {
  readonly options: readonly ScoredMove[] // every legal move, the best first
  readonly equallyGood: number            // how many share the best score, at least 1
}                                         // the bot plays options[0]

export type Bot = {
  readonly name: BotName
  readonly label: string // 'Random', as the player sees it
  // `random` gives numbers from 0 up to but not including 1, like Math.random.
  // Throws if the game has ended.
  choose(state: GameState, random: () => number): BotChoice
}
