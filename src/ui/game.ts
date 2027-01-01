// The one game on the page. The board, the panel and the sounds all use it, and do
// not know about each other.
import type { BotChoice, BotName } from '../bots'
import { claimDraw, playMove, startGame } from '../rules'
import type { Color, GameState, Move, Square } from '../rules'

// Who plays a side.
export type Player = 'person' | BotName

export type BotTurn = {
  readonly bot: BotName
  readonly before: GameState // in which the bot chose
  readonly choice: BotChoice
}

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
  | 'new-player' // has no sound

export type CurrentGame = {
  readonly state: GameState
  readonly selected: Square | null // the piece that is selected or being dragged
  readonly players: Readonly<Record<Color, Player>>
  readonly canClaimDraw: boolean // there is a claim, and a person has the move
  readonly lastBotTurn: BotTurn | null // null before the first, and after startAgain
  // Does nothing if the piece is already selected, if the square has no piece of the
  // side to move, if a bot has the move, or if the game has ended.
  pickUp(square: Square): void
  putBack(): void // no event if nothing is selected
  // These three also clear the selection, without a 'put-back'.
  play(move: Move): void // throws if the move is not legal
  claimDraw(): void // 'game-end', throws if `canClaimDraw` is false
  startAgain(): void // from the official starting position, with the same players
  // Gives 'new-player'. Nothing happens if this already is the player. Clears the
  // selection if this side has the move. The game goes on.
  setPlayer(color: Color, player: Player): void
  // Plays options[0] and keeps the turn as lastBotTurn. Gives the same event as
  // play(). Throws if the game is not at `before` any more.
  playBotTurn(turn: BotTurn): void
  // Calls the listener after each event, when `state` and `selected` are up to date.
  onEvent(listener: (event: GameEvent) => void): void
}

export function createGame(
  start: GameState,
  startPlayers: Readonly<Record<Color, Player>>,
): CurrentGame {
  let state = start
  let players = startPlayers
  let lastBotTurn: BotTurn | null = null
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

  function canClaimDraw(): boolean {
    return state.drawClaim !== null && players[state.turn] === 'person'
  }

  return {
    get state() {
      return state
    },
    get selected() {
      return selected
    },
    get players() {
      return players
    },
    get canClaimDraw() {
      return canClaimDraw()
    },
    get lastBotTurn() {
      return lastBotTurn
    },
    pickUp(square) {
      if (state.result || square === selected) return
      if (players[state.turn] !== 'person') return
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
      if (!canClaimDraw()) throw new Error('The player has no draw to claim')
      update(claimDraw(state), null, 'game-end')
    },
    startAgain() {
      lastBotTurn = null
      update(startGame(), null, 'new-game')
    },
    setPlayer(color, player) {
      if (players[color] === player) return
      players = { ...players, [color]: player }
      update(state, color === state.turn ? null : selected, 'new-player')
    },
    playBotTurn(turn) {
      if (turn.before !== state) throw new Error('The bot chose in another position')
      const best = turn.choice.options[0]
      if (!best) throw new Error('The bot has no move')
      const next = playMove(state, best.move)
      lastBotTurn = turn
      update(next, null, eventOfMove(next))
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
