// The one game on the page. The board, the panel and the sounds all use it, and do
// not know about each other.
import { claimDraw, playMove, startGame } from '../rules'
import type { GameState, Move, Square } from '../rules'

// What just happened. Each action gives one event, the most important that fits:
// game-end, then check, then capture, then move.
export type GameEvent =
  | 'pick-up'
  | 'put-back'
  | 'move'
  | 'capture'
  | 'check'
  | 'game-end'
  | 'new-game' // has no sound

export type CurrentGame = {
  readonly state: GameState
  readonly selected: Square | null // the piece that is selected or being dragged
  // Does nothing if the piece is already selected, if the square has no piece of the
  // side to move, or if the game has ended.
  pickUp(square: Square): void
  putBack(): void // no event if nothing is selected
  // These three also clear the selection, without a 'put-back'.
  play(move: Move): void // throws if the move is not legal
  claimDraw(): void // 'game-end', throws if there is no draw to claim
  startAgain(): void // from the official starting position
  // Calls the listener after each event, when `state` and `selected` are up to date.
  onEvent(listener: (event: GameEvent) => void): void
}

export function createGame(start: GameState): CurrentGame {
  let state = start
  let selected: Square | null = null
  const listeners: ((event: GameEvent) => void)[] = []

  function update(
    next: GameState,
    nowSelected: Square | null,
    event: GameEvent,
  ): void {
    state = next
    selected = nowSelected
    for (const listener of listeners) listener(event)
  }

  return {
    get state() {
      return state
    },
    get selected() {
      return selected
    },
    pickUp(square) {
      if (state.result || square === selected) return
      if (state.position.get(square)?.color !== state.turn) return
      update(state, square, 'pick-up')
    },
    putBack() {
      if (selected) update(state, null, 'put-back')
    },
    play(move) {
      const next = playMove(state, move)
      update(next, null, eventOfMove(next))
    },
    claimDraw() {
      update(claimDraw(state), null, 'game-end')
    },
    startAgain() {
      update(startGame(), null, 'new-game')
    },
    onEvent(listener) {
      listeners.push(listener)
    },
  }
}

function eventOfMove({ result, isCheck, lastMove }: GameState): GameEvent {
  if (result) return 'game-end'
  if (isCheck) return 'check'
  return lastMove?.isCapture ? 'capture' : 'move'
}
