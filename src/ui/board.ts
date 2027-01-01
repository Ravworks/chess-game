import type { GameState, LegalMove, Square } from '../rules/types'
import './board.css'
import { drawPiece, pieceName } from './pieces'

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] // the columns, from the left
const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'] // the rows, from the top

export type Board = {
  element: HTMLElement
  // Draws this state in place of the one that is on the board, with the selected
  // piece, the squares it may go to, the last move and a king in check marked.
  // `canPickUp` is whether the player may move now: then the mouse shows a hand on the
  // pieces of the side to move.
  show(state: GameState, selected: Square | null, canPickUp: boolean): void
  // Holds the piece on this square at a point in the window, until the next show().
  drag(square: Square, x: number, y: number): void
  // The square at a point in the window, or null outside the squares.
  squareAt(x: number, y: number): Square | null
}

// Makes an empty board, seen from White's side.
export function createBoard(): Board {
  const element = document.createElement('div')
  element.className = 'board'

  const squares = new Map<Square, HTMLElement>()
  ranks.forEach((rank, row) => {
    element.append(createLabel('rank', rank))
    files.forEach((file, column) => {
      const square = document.createElement('div')
      const isLight = (row + column) % 2 === 0 // the top left corner is light
      square.className = `square ${isLight ? 'light' : 'dark'}`
      square.dataset.square = file + rank
      squares.set(file + rank, square)
      element.append(square)
    })
  })
  element.append(...files.map((file) => createLabel('file', file)))

  return {
    element,
    show(state, selected, canPickUp) {
      const { position, turn, legalMoves, lastMove, isCheck } = state
      const targets = new Map<Square, LegalMove>()
      for (const move of legalMoves) {
        if (move.from === selected) targets.set(move.to, move)
      }

      for (const [name, square] of squares) {
        const piece = position.get(name)
        if (piece) {
          square.dataset.piece = pieceName(piece)
          square.replaceChildren(drawPiece(piece))
        } else {
          delete square.dataset.piece
          square.replaceChildren()
        }
        square.classList.toggle('movable', canPickUp && piece?.color === turn)

        mark(square, 'selected', name === selected && 'true')
        const target = targets.get(name)
        mark(square, 'legal', target && (target.isCapture ? 'capture' : 'move'))
        const isFrom = name === lastMove?.from
        mark(square, 'lastMove', isFrom ? 'from' : name === lastMove?.to && 'to')
        const isKingToMove = piece?.type === 'king' && piece.color === turn
        mark(square, 'check', isCheck && isKingToMove && 'true')
      }
    },
    drag(name, x, y) {
      const square = squares.get(name)
      const piece = square?.querySelector<HTMLElement>('.piece')
      if (!square || !piece) throw new Error(`There is no piece on ${name}`)
      const { left, top, width, height } = square.getBoundingClientRect()
      piece.classList.add('dragged')
      piece.style.translate = `${x - left - width / 2}px ${y - top - height / 2}px`
    },
    squareAt(x, y) {
      const square = document.elementFromPoint(x, y)?.closest<HTMLElement>('.square')
      return square?.dataset.square ?? null
    },
  }
}

// Sets a data attribute of the square, or removes it if there is no value.
function mark(
  square: HTMLElement,
  name: string,
  value: string | false | undefined,
): void {
  if (value) square.dataset[name] = value
  else delete square.dataset[name]
}

function createLabel(kind: 'file' | 'rank', text: string): HTMLElement {
  const label = document.createElement('div')
  label.className = `label ${kind}`
  label.textContent = text
  return label
}
