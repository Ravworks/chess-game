import type { Position, Square } from '../rules/types'
import './board.css'
import { drawPiece, pieceName } from './pieces'

const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'] // the columns, from the left
const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'] // the rows, from the top

export type Board = {
  element: HTMLElement
  // Draws this position in place of the one that is on the board.
  show(position: Position): void
  // Marks this square as the selected one, or none.
  select(square: Square | null): void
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
    show(position) {
      for (const [name, square] of squares) {
        const piece = position.get(name)
        if (piece) {
          square.dataset.piece = pieceName(piece)
          square.replaceChildren(drawPiece(piece))
        } else {
          delete square.dataset.piece
          square.replaceChildren()
        }
      }
    },
    select(selected) {
      for (const [name, square] of squares) {
        if (name === selected) square.dataset.selected = 'true'
        else delete square.dataset.selected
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

function createLabel(kind: 'file' | 'rank', text: string): HTMLElement {
  const label = document.createElement('div')
  label.className = `label ${kind}`
  label.textContent = text
  return label
}
