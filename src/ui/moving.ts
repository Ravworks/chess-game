import type { Move, Square } from '../rules'
import { settings } from '../settings'
import type { Board } from './board'
import type { CurrentGame } from './game'
import { choosePromotion } from './promotion'

// The mouse button that is down, and where it went down.
type Press = {
  square: Square
  x: number
  y: number
  wasSelected: boolean // the piece here was already selected before this press
  hasMoved: boolean // too far to still be a click
}

// Shows the game on the board, and lets the player move by dragging or clicking.
export function letPlayerMove(board: Board, game: CurrentGame): void {
  let press: Press | null = null

  // Drawing again also puts a dragged piece down.
  function draw(): void {
    const { state, selected, players } = game
    const canPickUp = !state.result && players[state.turn] === 'person'
    board.show(state, selected, canPickUp)
  }

  // Pressing a piece of the side to move selects it, so then the mouse holds it.
  function isHolding(press: Press): boolean {
    return game.selected === press.square
  }

  // For when the browser missed the end of a press.
  function cancelPress(): void {
    press = null
    game.putBack()
  }

  // Lets the pressed piece follow the mouse, once it is clear that this is a drag.
  function follow(press: Press, { clientX, clientY }: MouseEvent): void {
    const distance = Math.hypot(clientX - press.x, clientY - press.y)
    if (distance >= settings.dragStartDistance) press.hasMoved = true
    if (press.hasMoved && isHolding(press)) board.drag(press.square, clientX, clientY)
  }

  // Plays the move of the selected piece, or puts it back if it may not go there.
  function moveTo(from: Square, to: Square | null): void {
    const move = game.state.legalMoves.find(
      (legal) => legal.from === from && legal.to === to,
    )
    if (!move) game.putBack()
    else if (move.promotion) void promote(move)
    else game.play(move)
  }

  async function promote({ from, to }: Move): Promise<void> {
    const before = game.state
    draw() // the pawn waits on its old square
    const promotion = await choosePromotion(before.turn, to)
    if (game.state !== before) return // the game went on without this choice
    if (promotion) game.play({ from, to, promotion })
    else game.putBack()
  }

  board.element.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return
    event.preventDefault() // no selecting of text
    if (press) cancelPress()

    const { clientX: x, clientY: y } = event
    const square = board.squareAt(x, y)
    if (!square) return
    const wasSelected = game.selected === square
    // Select the piece at once, instead of when the button comes up.
    game.pickUp(square)
    press = { square, x, y, wasSelected, hasMoved: false }
  })

  // On the window, because a drag can leave the board and even the browser.
  window.addEventListener('mousemove', (event) => {
    if (!press) return
    const isLeftButtonDown = (event.buttons & 1) === 1
    if (isLeftButtonDown) follow(press, event)
    else cancelPress()
  })

  window.addEventListener('mouseup', (event) => {
    if (event.button !== 0 || !press) return
    follow(press, event)
    const ended = press
    press = null
    const target = board.squareAt(event.clientX, event.clientY)

    if (isHolding(ended)) {
      // A drag ends here. Outside the board there is no target, and the piece goes
      // back. A click only cancels if the piece was already selected.
      if (ended.hasMoved) moveTo(ended.square, target)
      else if (ended.wasSelected) game.putBack()
    } else if (game.selected && (!ended.hasMoved || target === ended.square)) {
      moveTo(game.selected, ended.square) // the second click
    }
    // Otherwise nothing was selected, or the mouse slid off the square: not a click.
  })

  // The right button would open a menu over a piece that is being dragged.
  window.addEventListener('contextmenu', (event) => {
    if (press) event.preventDefault()
  })

  game.onEvent(() => {
    // A new game, a claimed draw or the move of a bot can come while the mouse button
    // is down. Another bot can also be chosen then, which leaves the piece selected.
    if (!game.selected) press = null
    draw()
  })
  draw()
}
