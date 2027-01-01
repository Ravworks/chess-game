import { movePiece } from '../rules'
import type { Position, Square } from '../rules'
import { settings } from '../settings'
import type { Board } from './board'

// The mouse button that is down, and where it went down.
type Press = {
  square: Square
  x: number
  y: number
  selectedBefore: Square | null // the selection when the button went down
  hasMoved: boolean // too far to still be a click
}

// Shows the position, and lets the player move its pieces by dragging or clicking.
export function letPlayerMove(board: Board, start: Position): void {
  let position = start
  let selected: Square | null = null
  let press: Press | null = null

  function select(square: Square | null): void {
    selected = square
    board.select(square)
  }

  // Ends a move, a drag or a selection. Redrawing also puts a dragged piece down.
  function finish(next: Position): void {
    position = next
    press = null
    select(null)
    board.show(position)
  }

  // Lets the pressed piece follow the mouse, once it is clear that this is a drag.
  function follow(press: Press, { clientX, clientY }: MouseEvent): void {
    const distance = Math.hypot(clientX - press.x, clientY - press.y)
    if (distance >= settings.dragStartDistance) press.hasMoved = true
    if (!press.hasMoved || !position.has(press.square)) return
    if (selected !== press.square) select(press.square)
    board.drag(press.square, clientX, clientY)
  }

  board.element.addEventListener('mousedown', (event) => {
    if (event.button !== 0) return
    event.preventDefault() // no selecting of text
    if (press) finish(position) // the browser missed the end of the last press

    const { clientX: x, clientY: y } = event
    const square = board.squareAt(x, y)
    if (!square) return
    press = { square, x, y, selectedBefore: selected, hasMoved: false }
    // Mark the piece at once, instead of when the button comes up.
    if (!selected && position.has(square)) select(square)
  })

  // On the window, because a drag can leave the board and even the browser.
  window.addEventListener('mousemove', (event) => {
    if (!press) return
    const isLeftButtonDown = (event.buttons & 1) === 1
    if (isLeftButtonDown) follow(press, event)
    else finish(position) // the browser missed the end of this press
  })

  window.addEventListener('mouseup', (event) => {
    if (event.button !== 0 || !press) return
    follow(press, event)
    const { square, selectedBefore, hasMoved } = press
    const target = board.squareAt(event.clientX, event.clientY)
    press = null

    if (hasMoved && position.has(square)) {
      // A drag. Outside the board there is no target, and the piece goes back.
      finish(target ? movePiece(position, square, target) : position)
    } else if (hasMoved && target !== square) {
      // Pressed an empty square and slid off it: not a click.
    } else if (selectedBefore) {
      // The second click. On the selected piece itself, it only cancels.
      finish(movePiece(position, selectedBefore, square))
    }
    // Otherwise it was the first click, and pressing already selected the piece.
  })

  // The right button would open a menu over a piece that is being dragged.
  window.addEventListener('contextmenu', (event) => {
    if (press) event.preventDefault()
  })

  finish(start)
}
